import { describe, it, expect } from "vitest";
import {
  article,
  phrase,
  conjugate,
  validOrder,
  space,
} from "../../src/engines/grammar";
import {
  first,
  accuracy,
  mastery,
  streak,
  schedule,
  day,
  shift,
  target,
  matches,
  percent,
} from "../../src/engines/metrics";
import { byId, questions, topics, schema, graded } from "../../src/content";
import type { Attempt } from "../../src/database";
describe("forms", () => {
  it.each(["der Mann", "den Mann", "dem Mann", "des Mannes"])(
    "%s",
    (expected) =>
      expect(
        phrase(["der", "den", "dem", "des"].indexOf(expected.split(" ")[0]), 0)
          ?.text,
      ).toBe(expected),
  );
  it("adjective paradigms", () => {
    expect(phrase(2, 0, 0, "gut")?.text).toBe("dem guten Mann");
    expect(phrase(0, 0, 1, "gut")?.text).toBe("ein guter Mann");
    expect(phrase(1, 0, 1, "gut")?.text).toBe("einen guten Mann");
    expect(phrase(2, 10, 0, "klein", true)?.text).toBe("den kleinen Kindern");
    expect(article(0, 3, 1)).toBeNull();
    expect(phrase(2, 11, 0, "", true)?.text).toBe("den Autos");
  });
  it("fixed cases", () => {
    expect("mit " + phrase(2, 11)?.text).toBe("mit dem Auto");
    expect("für " + phrase(1, 0)?.text).toBe("für den Mann");
  });
  it("direction and place", () => {
    const sample = byId.wechsel.examples.map((x) => x.sentence);
    expect(sample).toEqual(
      expect.arrayContaining([
        "Ich gehe in die Schule.",
        "Ich bin in der Schule.",
        "Ich laufe im Park.",
      ]),
    );
    expect(space("auf", true)).toContain("auf die Kiste");
    expect(space("in", false)).toContain("in der Kiste");
  });
  it("subordinate order", () => {
    expect(validOrder("Ich bleibe zu Hause, weil ich krank bin.")).toBe(true);
    expect(validOrder("Ich bleibe zu Hause, weil ich bin krank.")).toBe(false);
  });
  it("auxiliaries and prefix", () => {
    expect(conjugate("aufstehen", 0, 0)).toBe("stehe auf");
    expect(conjugate("aufstehen", 0, 2)).toBe("bin aufgestanden");
    expect(conjugate("lesen", 1, 0)).toBe("liest");
    expect(conjugate("gehen", 2, 5)).toBe("wird gegangen sein");
    expect(conjugate("?", 0, 0)).toBe("—");
  });
});
describe("evidence", () => {
  const a = graded(byId.dat).map(
    (q, i) =>
      ({
        topic: "dat",
        time: i,
        q: q.id,
        ok: true,
        review: false,
        retry: false,
        self: false,
      }) as Attempt,
  );
  it("separates first tries", () => {
    expect(
      accuracy(
        first([
          ...a,
          { ...a[0], retry: true, ok: false },
          { ...a[0], ok: false, self: true },
        ]),
      ),
    ).toBe(100);
    expect(percent(0, 0)).toBeNull();
  });
  it("insufficient data", () => {
    expect(mastery(byId.dat, a.slice(0, 2)).score).toBeNull();
    expect(mastery(byId.dat, a).mastered).toBe(false);
  });
  it("delayed retention", () => {
    expect(
      mastery(
        byId.dat,
        a.map((x) => ({ ...x, review: true, delayed: true })),
      ).mastered,
    ).toBe(true);
    expect(
      mastery(
        byId.dat,
        a.map((x) => ({ ...x, review: true, delayed: true, ok: false })),
      ).score,
    ).toBe(20);
  });
  it("streak including yesterday", () => {
    expect(
      streak(new Set(["2026-03-29", "2026-03-28", "2026-03-26"]), "2026-03-30"),
    ).toBe(2);
  });
  it("impossible goal", () => {
    expect(target(10, 9, 100, 2, 20)?.need).toBe(Infinity);
    expect(target(10, 8, 90, 5, 12)?.left).toBe(10);
    expect(target(1, 2, 50, 5, 10)).toBeNull();
  });
  it("calendar days around both Berlin transitions", () => {
    expect(day(new Date("2026-03-29T22:30Z"))).toBe("2026-03-30");
    expect(day(new Date("2026-10-25T22:30Z"))).toBe("2026-10-25");
    expect(shift("2026-10-25", 1)).toBe("2026-10-26");
  });
  it("again, hard, good and easy", () => {
    const steps = [0, 1, 3, 7, 14],
      d = "2026-03-28",
      x = schedule("x", undefined, 2, steps, d);
    expect(x.due).toBe("2026-03-29");
    expect(schedule("x", x, 3, steps, x.due).due).toBe("2026-04-05");
    expect(schedule("x", x, 1, steps, d).level).toBe(1);
    expect(schedule("x", x, 0, steps, d).due).toBe(d);
  });
});
describe("curriculum", () => {
  it("accepted answers, NFC, punctuation, capitals and umlauts", () => {
    const q = questions("passiv").find((x) => x.type === "Umformung")!;
    expect(matches(q, "  Der Code wird  vom Team gepru\u0308ft ")).toBe(true);
    expect(matches(q, "Der Code wird gepruft.")).toBe(false);
    expect(matches(q, "Der code wird geprüft.")).toBe(false);
    expect(matches(q, "Der Code wird geprüft.")).toBe(true);
    expect(matches({ ...q, answer: "Straße" }, "Strasse")).toBe(false);
  });
  it("valid topic graph and unique exercise ids", () => {
    const ids = topics.flatMap((t) => t.exercises);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of topics) {
      expect(schema.safeParse(t).success).toBe(true);
      expect(graded(t).length).toBeGreaterThanOrEqual(15);
      for (const key of [...t.prerequisites, ...t.related])
        expect(byId[key]).toBeDefined();
      for (const q of questions(t.id)) expect(matches(q, q.answer)).toBe(true);
    }
    expect(schema.safeParse({ ...topics[0], level: "X" }).success).toBe(false);
  });
});
