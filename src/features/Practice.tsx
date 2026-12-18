import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, enqueue, record, type Quiz } from "../database";
import {
  byId,
  formats,
  levels,
  questions,
  question,
  topics,
  type Item,
} from "../content";
import { usePrefs, useLang, useStats, flash } from "../state";
import { matches, ratings } from "../engines/metrics";
import { Blocks } from "../components/Visual";
import { Select, NumberField, Go, Button, Save } from "../components/shared";
import { useVoice } from "../hooks/speech";
function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function choose(pool: Item[], mode: string) {
  if (mode === "Revision") return pool;
  const shuffled = shuffle(pool);
  if (mode !== "Diagnose") return shuffled;
  const bands = levels.map((level) =>
    shuffled.filter((q) => byId[q.topic].level === level),
  );
  return Array.from(
    { length: Math.max(...bands.map((x) => x.length)) },
    (_, i) => bands.flatMap((x) => (x[i] ? [x[i]] : [])),
  ).flat();
}
export default function Practice() {
  const [params] = useSearchParams(),
    l = useLang(),
    p = usePrefs(),
    s = useStats(),
    speak = useVoice();
  const [mode, M] = useState(params.get("mode") || "Praxis"),
    [topic, T] = useState(byId[params.get("topic") ?? ""]?.title || "Alle"),
    [level, L] = useState("Alle"),
    [type, Y] = useState(params.get("type") || "Alle"),
    [difficulty, D] = useState("Alle"),
    [count, C] = useState(Number(params.get("count")) || 10),
    [limit, B] = useState(0),
    [setup, show] = useState(!!params.size),
    [custom, U] = useState(false);
  const active = useLiveQuery(
    async () => (await db.quiz.get("active")) ?? null,
    [],
  );
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!active?.deadline) return;
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, [active?.deadline]);
  if (active === undefined) return <p>…</p>;
  const missed = s.mistakes.filter(
    (m) =>
      mode === "Fehler" ||
      (mode === "Offen" && !m.understood) ||
      (mode === "Häufig" && m.count > 1),
  );
  const pool =
    active && !setup
      ? []
      : topics
          .filter(
            (t) =>
              (topic === "Alle" || t.title === topic) &&
              (level === "Alle" || t.level === level) &&
              (difficulty === "Alle" || String(t.difficulty) === difficulty) &&
              (mode !== "Schwach" || s.weak.some((x) => x.t.id === t.id)),
          )
          .flatMap((t) => questions(t.id))
          .filter(
            (q) =>
              (type === "Alle" || type === q.type) &&
              (q.type !== "Hören" || speak) &&
              (!p.de || !["Übersetzung", "Zuordnung"].includes(q.type)) &&
              (!["Fehler", "Offen", "Häufig"].includes(mode) ||
                missed.some((x) => x.id === q.id)) &&
              (!["Diagnose", "Prüfung"].includes(mode) || !q.self) &&
              (!q.self ||
                type !== "Alle" ||
                mode === "Lernen" ||
                mode === "Revision" ||
                ["Fehler", "Offen", "Häufig"].includes(mode)),
          );
  const poolIndex = new Map(pool.map((q) => [q.id, q]));
  const eligible =
    mode === "Revision"
      ? s.due.flatMap((x) => poolIndex.get(x.id) ?? [])
      : pool;
  async function start() {
    const ids = choose(eligible, mode)
      .slice(0, count)
      .map((x) => x.id);
    if (!ids.length) return;
    await db.quiz.put({
      id: "active",
      session: Date.now(),
      ids,
      index: 0,
      started: Date.now(),
      mode,
      answer: "",
      deadline: limit ? Date.now() + limit * 60000 : 0,
      feedback: false,
      retry: false,
      correct: 0,
      ok: false,
    });
    tick(Date.now());
    show(false);
  }
  if (active && !setup) {
    const end =
      active.index >= active.ids.length ||
      (!!active.deadline && active.deadline <= now);
    if (end)
      return (
        <div className="stack">
          <h1>
            {active.index >= active.ids.length
              ? l("Session complete", "Fertig")
              : l("Time is up", "Zeit abgelaufen")}
          </h1>
          <section className="stack">
            <h2>
              {active.correct} / {active.ids.length}{" "}
              {l("on first try", "beim ersten Versuch")}
            </h2>
            {active.mode === "Diagnose" && (
              <p>
                {l(
                  "Informal estimate only. Revisit the topics missed below.",
                  "Keine offizielle Einstufung. Wiederhole die Themen mit Fehlern.",
                )}
              </p>
            )}
            {Array.from(
              new Set(
                s.attempts
                  .filter((x) => x.session === active.session && !x.ok)
                  .map((x) => x.topic),
              ),
            ).map((id) => (
              <Go key={id} to={"/practice?topic=" + id}>
                {byId[id].title} →
              </Go>
            ))}
            <div className="actions">
              <Go to="/analytics">{l("Analytics", "Statistik")}</Go>
              <Button onClick={() => db.quiz.clear()}>Neue Runde</Button>
            </div>
          </section>
        </div>
      );
    const q = question(active.ids[active.index]);
    return (
      <div className="stack">
        <div className="between">
          <h1>
            Übungen · {active.index + 1}/{active.ids.length}
          </h1>
          {!!active.deadline && (
            <b>{Math.ceil((active.deadline - now) / 1000)} s</b>
          )}
          <Button variant="outline" onClick={() => show(true)}>
            {l("Pause", "Pause")}
          </Button>
        </div>
        <Question
          key={q.id + active.index + String(active.retry)}
          q={q}
          quiz={active}
          speak={speak}
        />
      </div>
    );
  }
  return (
    <div className="stack">
      <h1>Übungen</h1>
      {active && active.index < active.ids.length && (
        <Button onClick={() => show(false)}>
          {l("Resume", "Fortsetzen")} · {active.mode} {active.index + 1}/
          {active.ids.length}
        </Button>
      )}
      <section className="stack">
        <h2>{l("Build a session", "Übungen zusammenstellen")}</h2>
        <div className="fields">
          <Select
            label="Modus"
            options={[
              "Lernen",
              "Praxis",
              "Prüfung",
              "Revision",
              "Schwach",
              "Mix",
              "Fehler",
              "Offen",
              "Häufig",
              "Diagnose",
            ]}
            value={mode}
            set={(x) => {
              M(x);
              B(x === "Prüfung" ? 10 : 0);
              if (x === "Mix") T("Alle");
            }}
          />
          <Select
            label="Thema"
            options={["Alle", ...topics.map((t) => t.title)]}
            value={topic}
            set={T}
          />
          <Select
            label="Stufe"
            options={["Alle", ...levels]}
            value={level}
            set={L}
          />
          <Select
            label="Schwierigkeit"
            options={["Alle", "1", "2", "3", "4", "5"]}
            value={difficulty}
            set={D}
          />
        </div>
        <div className="fields">
          <Select
            label="Typ"
            options={["Alle", ...formats]}
            value={type}
            set={Y}
          />
          <Select
            label="Anzahl"
            options={[
              ...new Set([
                "5",
                "10",
                "20",
                "30",
                "50",
                String(count),
                "Eigene",
              ]),
            ]}
            value={custom ? "Eigene" : String(count)}
            set={(x) => {
              U(x === "Eigene");
              if (+x) C(+x);
            }}
          />
          {custom && <NumberField label="Fragen" value={count} set={C} />}
          <NumberField label="Minuten (0 = ∞)" min={0} value={limit} set={B} />
        </div>
        <p>
          {eligible.length}{" "}
          {l(
            "available. A new round replaces the paused queue. Answers stay saved.",
            "verfügbar. Eine neue Runde ersetzt die Pause. Antworten bleiben gespeichert.",
          )}
        </p>
        {!eligible.length && (
          <p>
            {l(
              "No matching items. Check filters, due dates or language and voice settings.",
              "Keine passenden Aufgaben. Prüfe Filter, Fälligkeit, Sprache und Stimme.",
            )}
          </p>
        )}
        {!speak && (
          <p>
            {l(
              "Listening requires a local German system voice.",
              "Zum Hören ist eine lokale deutsche Stimme nötig.",
            )}
          </p>
        )}
        <Button
          disabled={
            !eligible.length ||
            !Number.isInteger(count) ||
            count < 1 ||
            count > 10000 ||
            !Number.isInteger(limit) ||
            limit < 0 ||
            limit > 10000
          }
          onClick={start}
        >
          {l("Start practice", "Starten")} ·{" "}
          {Math.min(count || 0, eligible.length)}
        </Button>
      </section>
    </div>
  );
}
function Question({
  q,
  quiz,
  speak,
}: {
  q: Item;
  quiz: Quiz;
  speak: ReturnType<typeof useVoice>;
}) {
  const p = usePrefs(),
    l = useLang(),
    [reveal, R] = useState(false),
    [rating, rate] = useState(2),
    [busy, B] = useState(false),
    [choices] = useState(() => shuffle(q.options)),
    [answer, A] = useState(
      quiz.answer ||
        (q.type === "Satzbau" ? shuffle(q.model.split(" ")).join(" ") : ""),
    );
  const { feedback, ok } = quiz;
  function input(v: string) {
    A(v);
    void db.quiz.update("active", { answer: v });
  }
  async function submit(correct: boolean, rating: number | null = null) {
    if (busy) return;
    B(true);
    try {
      await record(q, { ...quiz, answer }, correct, p, rating);
    } finally {
      B(false);
    }
  }
  function advance(retry = false, similar = false) {
    const ids = [...quiz.ids];
    if (similar) {
      const next =
        questions(q.topic).find(
          (x) => x.type === q.type && !ids.includes(x.id),
        ) ??
        questions(q.topic).find((x) => x.type === "Auswahl" && x.id !== q.id)!;
      ids.splice(quiz.index + 1, 0, next.id);
    }
    if (retry) {
      A(q.type === "Satzbau" ? shuffle(q.model.split(" ")).join(" ") : "");
      R(false);
    }
    void db.quiz.put({
      ...quiz,
      ids,
      index: quiz.index + (retry ? 0 : 1),
      started: Date.now(),
      answer: "",
      feedback: false,
      retry,
    });
  }
  return (
    <section className="stack">
      <div className="between">
        <Link to={"/lesson/" + q.topic}>{byId[q.topic].title}</Link>
        <small className="tag">{q.type}</small>
      </div>
      <h2>{q.prompt}</h2>
      {!feedback && (
        <>
          {answer && (
            <small role="status">
              {answer === quiz.answer
                ? l("Saved", "Gespeichert")
                : l("Saving…", "Speichern…")}
            </small>
          )}
          {q.type === "Hören" && (
            <Button disabled={!speak} onClick={() => speak?.(q.model)}>
              Anhören
            </Button>
          )}
          {choices.length ? (
            <div className="actions">
              {choices.map((x) => (
                <button
                  key={x}
                  className="token"
                  aria-pressed={x === answer}
                  onClick={() => input(x)}
                >
                  {x}
                </button>
              ))}
            </div>
          ) : q.type === "Satzbau" ? (
            <Blocks words={answer.split(" ")} set={(w) => input(w.join(" "))} />
          ) : (
            <>
              <input
                aria-label="Antwort"
                value={answer}
                autoComplete="off"
                onChange={(e) => input(e.target.value)}
              />
              <div className="actions">
                {[..."äöüÄÖÜß"].map((x) => (
                  <button
                    key={x}
                    className="token"
                    onClick={() => input(answer + x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
          {quiz.mode !== "Prüfung" && (
            <details open={quiz.mode === "Lernen"}>
              <summary>{l("Hint", "Tipp")}</summary>
              <p>{q.hint[+p.de]}</p>
            </details>
          )}
          {quiz.mode === "Revision" && !q.self && (
            <Select
              label={l(
                "How difficult was recall? Wrong answers repeat today.",
                "Wie schwer war es? Fehler heute wiederholen.",
              )}
              options={p.de ? ["Nochmal", "Schwer", "Gut", "Leicht"] : ratings}
              value={
                (p.de ? ["Nochmal", "Schwer", "Gut", "Leicht"] : ratings)[
                  rating
                ]
              }
              set={(v) =>
                rate(
                  [...ratings, "Nochmal", "Schwer", "Gut", "Leicht"].indexOf(
                    v,
                  ) % 4,
                )
              }
            />
          )}
          {!reveal ? (
            <Button
              disabled={busy || (!answer.trim() && !q.self)}
              onClick={() =>
                q.self
                  ? R(true)
                  : submit(
                      matches(q, answer),
                      quiz.mode === "Revision" ? rating : null,
                    )
              }
            >
              {q.self
                ? l("Show model answer", "Musterlösung")
                : l("Check answer", "Prüfen")}
            </Button>
          ) : (
            <>
              <h3>{q.model}</h3>
              <p>
                {l(
                  "Assess yourself. This does not affect accuracy.",
                  "Selbsteinschätzung ohne Einfluss auf die Trefferquote.",
                )}
              </p>
              <div className="actions">
                {ratings.map((r, i) => (
                  <Button
                    key={r}
                    disabled={busy}
                    onClick={() => submit(i > 0, i)}
                  >
                    {["Nochmal", "Schwer", "Gut", "Leicht"][i]}
                  </Button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {feedback && (
        <>
          <div className="well" role="status">
            <h2 className={ok ? "good" : "bad"}>
              {ok ? l("Correct", "Richtig") : l("Try once more", "Noch einmal")}
            </h2>
            <p>
              {l("Your answer", "Deine Antwort")} · {quiz.answer || "—"}
            </p>
            <b>
              {l("Key", "Lösung")} · {q.answer}
            </b>
            <p>{q.model}</p>
            {!p.de && (
              <p>
                {byId[q.topic].examples.find((e) => e.sentence === q.model)?.en}
              </p>
            )}
            {!ok && (
              <p>
                {q.category} ·{" "}
                {q.type === "Fehler finden"
                  ? l(
                      "The selected sentence was correct. Choose the erroneous form.",
                      "Dein Satz war richtig. Gesucht ist der Fehler.",
                    )
                  : q.type === "Kasus"
                    ? q.model
                    : quiz.answer.toLowerCase() === q.answer.toLowerCase()
                      ? l("Check capitalization.", "Prüfe die Großschreibung.")
                      : l(
                          "Compare your answer with the rule below",
                          "Vergleiche deine Form mit der Regel",
                        )}
              </p>
            )}
            <p>{q.explanation[+p.de]}</p>
            {!ok && <p>{byId[q.topic].exception[+p.de]}</p>}
            <Save kind="Fehler" text={q.prompt + " → " + q.answer} />
          </div>
          <div className="actions">
            <Button onClick={() => advance()}>{l("Next", "Weiter")}</Button>
            <Button variant="outline" onClick={() => advance(true)}>
              {l("Try again", "Erneut")}
            </Button>
            <Button variant="outline" onClick={() => advance(false, true)}>
              {l("Similar exercise", "Ähnliche Aufgabe")}
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                await enqueue(q.id);
                flash("✓ Revision");
              }}
            >
              {l("Add to revision", "Wiederholen")}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
