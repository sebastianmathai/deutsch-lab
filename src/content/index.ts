import { z } from "zod";
import source from "./topics.json";
const str = z.string().trim().min(1);
const bi = z.tuple([str, str]);
export const levels = ["A1", "A2", "B1", "B2", "C1"] as const;
const sample = z.object({
  key: z.number().int().nonnegative(),
  sentence: str,
  before: z.string(),
  after: z.string(),
  en: str,
  word: str,
  wrong: str,
});
export const schema = z.object({
  id: str.regex(/^[a-z0-9]+$/),
  title: str,
  english: str,
  level: z.enum(levels),
  category: str,
  difficulty: z.number().int().min(1).max(5),
  objective: bi,
  prerequisites: str.array(),
  related: str.array(),
  minutes: z.number().positive(),
  summary: bi,
  detail: bi,
  rule: bi,
  exception: bi,
  mistake: bi,
  examples: sample.array().min(5),
  visual: z.enum([
    "Kasus",
    "Position",
    "Deklination",
    "Satzbau",
    "Zeiten",
    "Umformung",
    "Beispiele",
  ]),
  practice: bi,
  sources: str.array(),
  origin: z.enum(["PDF", "Original"]),
  review: z.enum(["editorial", "verified", "draft"]),
  version: z.number(),
  exercises: str.array(),
});
export type Topic = z.infer<typeof schema>;
export const formats = [
  "Auswahl",
  "Lücke",
  "Satzbau",
  "Zuordnung",
  "Fehler finden",
  "Korrektur",
  "Übersetzung",
  "Hören",
  "Karteikarte",
  "Artikel",
  "Kasus",
  "Endung",
  "Konjugation",
  "Umformung",
  "Satzergänzung",
] as const;
export const itemSchema = z.object({
  id: str,
  topic: str,
  difficulty: z.number(),
  type: z.enum(formats),
  prompt: str,
  answer: str,
  alternatives: str.array(),
  options: str.array(),
  hint: bi,
  explanation: bi,
  category: str,
  model: str,
  self: z.boolean(),
});
export type Item = z.infer<typeof itemSchema>;
export const topics = source.map((row) => {
  const { title, detail } = row;
  const examples = row.examples.map((e) => ({
    ...e,
    sentence: e.before + e.word + e.after,
  }));
  const error = examples[0].wrong + " → " + examples[0].word;
  const t = schema.parse({
    ...row,
    objective: [
      "Use " + title + " in context.",
      title + " im Kontext anwenden.",
    ],
    rule: detail,
    mistake: [error, error],
    examples,
    practice: [
      "Rebuild the examples from memory, then vary the subject.",
      "Bilde die Beispiele aus dem Gedächtnis und ändere dann das Subjekt.",
    ],
    exercises: [],
  });
  Object.defineProperty(t, "exercises", {
    enumerable: true,
    get: () => questions(t.id).map((x) => x.id),
  });
  return t;
});
export const byId: Record<string, Topic> = Object.assign(
  Object.create(null),
  Object.fromEntries(topics.map((t) => [t.id, t])),
);
const rewrites: Record<string, string> = {
  perfekt: "Ins Perfekt, beginne mit „Ich“: Ich gehe nach Hause.",
  sub: "Verbinde die Sätze mit weil. Beginne mit „Ich bleibe“: Ich bleibe zu Hause. Ich bin krank.",
  k1: "Setze nur das Zitat in die indirekte Rede mit Konjunktiv I, ohne dass: Er sagt: „Ich bin bereit.“",
  k2: "Bitte im Konjunktiv II. Ändere nur das Modalverb: Können Sie mir helfen?",
  relative:
    "Verbinde mit einem Relativpronomen: Hier ist der Bus. Er fährt zum Markt.",
};
export function generate(t: Topic) {
  const items: Item[] = [];
  t.examples.forEach(
    ({ key: i, sentence: s, before, after, en, word: w, wrong }) => {
      const gap = before + "___" + after,
        bad = before + wrong + after;
      function add(
        type: Item["type"],
        prompt: string,
        answer: string,
        options: string[] = [],
        self = false,
        alternatives: string[] = [],
      ) {
        items.push(
          itemSchema.parse({
            id: t.id + "-" + i + "-" + type,
            topic: t.id,
            difficulty: t.difficulty,
            type,
            prompt,
            answer,
            options,
            self,
            alternatives,
            model: s,
            hint: t.summary,
            explanation: t.rule,
            category:
              type === "Satzbau"
                ? "Wortstellung"
                : type === "Endung"
                  ? "Adjektivendung"
                  : type === "Artikel"
                    ? "Artikel"
                    : type === "Kasus"
                      ? "Kasus"
                      : type === "Konjugation"
                        ? "Verbform"
                        : type === "Hören"
                          ? "Rechtschreibung"
                          : t.title,
          }),
        );
      }
      add("Auswahl", gap, w, [wrong, w]);
      add("Lücke", gap + " (" + [w, wrong].sort().join(" / ") + ")", w);
      add(
        "Satzbau",
        "Rekonstruiere den Beispielsatz. Anfang: " + s.split(" ")[0],
        s,
        [],
        true,
      );
      add(
        "Zuordnung",
        en,
        s,
        t.examples.map((e) => e.sentence),
      );
      add("Fehler finden", "Welche Variante ist falsch? · " + t.title, bad, [
        bad,
        s,
      ]);
      add(
        "Korrektur",
        "Korrigiere nur „" +
          wrong +
          "“ (" +
          [w, wrong].sort().join(" / ") +
          ") in: " +
          bad,
        w,
      );
      add("Übersetzung", en, s, [], true);
      add("Hören", "Schreibe den gehörten Satz.", s);
      add("Karteikarte", gap, w, [], true);
      add("Satzergänzung", before + "… (" + t.title + ")", s, [], true);
      if (["nom", "akk", "dat", "gen"].includes(t.id)) {
        add("Kasus", "Kasus von „" + w + "“ in: " + s, t.title, [
          "Nominativ",
          "Akkusativ",
          "Dativ",
          "Genitiv",
        ]);
        const plural =
          ({ nom: 4, akk: -1, dat: 3, gen: 4 } as Record<string, number>)[
            t.id
          ] === i;
        add(
          "Artikel",
          gap +
            " · " +
            t.title +
            " · " +
            (plural ? "Plural" : "Singular") +
            " · " +
            (/^ein/i.test(w) ? "unbestimmt" : "bestimmt"),
          w,
          [
            ...new Set([
              w,
              wrong,
              ...(w.startsWith("ein")
                ? ["ein", "einen", "einem", "einer"]
                : ["der", "den", "dem", "die", "das"]
              ).map((x) =>
                w[0] === w[0].toUpperCase()
                  ? x[0].toUpperCase() + x.slice(1)
                  : x,
              ),
            ]),
          ],
        );
      }
      if (t.id === "adj")
        add("Endung", gap + " · Endung", w, ["e", "en", "er", "em", "es"]);
      if (
        [
          "verb",
          "past",
          "modal",
          "k2",
          "k1",
          "perfekt",
          "future",
          "plus",
          "futuretwo",
        ].includes(t.id)
      )
        add("Konjugation", gap + " · " + t.title, w, [w, wrong]);
      if (i === 0 && rewrites[t.id]) add("Umformung", rewrites[t.id], s);
      if (t.id === "passiv" && i === 0)
        add(
          "Umformung",
          "Ins Vorgangspassiv mit oder ohne „vom Team“: Das Team prüft den Code.",
          s,
          [],
          false,
          [
            "Der Code wird vom Team geprüft.",
            "Vom Team wird der Code geprüft.",
          ],
        );
    },
  );
  return items;
}
const cache = new Map<string, Item[]>();
export function questions(id: string) {
  if (!cache.has(id)) cache.set(id, generate(byId[id]));
  return cache.get(id)!;
}
export function question(key: string) {
  return questions(key.split("-")[0]).find((q) => q.id === key)!;
}
export const graded = (t: Topic) =>
  questions(t.id).filter((q) => !q.self && q.type !== "Hören");
