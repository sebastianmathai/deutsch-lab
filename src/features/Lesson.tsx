import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, enqueue } from "../database";
import { byId, questions, type Topic } from "../content";
import { day } from "../engines/metrics";
import { usePrefs, useLang, flash } from "../state";
import { visuals } from "../components/Visual";
import { Go, Button, Save } from "../components/shared";
export default function Lesson() {
  const t = byId[useParams().id ?? ""];
  return t ? <Guide t={t} /> : <Go to="/library">Bibliothek</Go>;
}
function Guide({ t }: { t: Topic }) {
  const { id } = t,
    l = useLang(),
    i = +usePrefs().de,
    [sample, S] = useState(0),
    [answer, A] = useState("");
  const progress = useLiveQuery(() => db.progress.get(id), [id]),
    saved = useLiveQuery(() => db.bookmarks.get(id), [id]),
    step = progress?.step ?? 0;
  useEffect(() => {
    void db.transaction("rw", db.progress, async () => {
      const old = await db.progress.get(id);
      await db.progress.put({
        id,
        step: old?.step ?? 0,
        date: day(),
        done: old?.done ?? false,
        time: Date.now(),
      });
    });
  }, []);
  const move = async (n: number, done = false) => {
    await db.progress.put({
      id,
      step: n,
      date: day(),
      time: Date.now(),
      done: done || !!progress?.done,
    });
    window.scrollTo(0, 0);
  };
  const Visual = t.visual === "Beispiele" ? null : visuals[t.visual],
    e = t.examples[sample],
    q = questions(id)[0];
  const steps = i
    ? ["Konzept", "Modell", "Regeln", "Übung", "Fazit"]
    : ["Concept", "Visual guide", "Rules", "Guided practice", "Summary"];
  return (
    <div className="stack">
      <div className="between">
        <Link to="/library">
          ← {t.level} · {t.category}
        </Link>
        <Button
          variant="outline"
          onClick={() =>
            saved ? db.bookmarks.delete(id) : db.bookmarks.put({ id })
          }
        >
          {saved ? "★" : "☆"} {l("Bookmark", "Merken")}
        </Button>
      </div>
      <h1>{t.title}</h1>
      <div className="actions">
        {steps.map((x, j) => (
          <Button
            key={x}
            variant={step === j ? "default" : "outline"}
            onClick={() => move(j)}
          >
            {j + 1} {x}
          </Button>
        ))}
      </div>
      <section className="stack">
        <h2>{steps[step]}</h2>
        {step === 0 && (
          <>
            <h3>{t.summary[i]}</h3>
            <p>{t.detail[i]}</p>
            <div className="well">
              <h2>
                {e.before}
                <mark>{e.word}</mark>
                {e.after}
              </h2>
              {!i && <p>{e.en}</p>}
            </div>
          </>
        )}
        {step === 1 && (
          <>
            {Visual && <Visual topic={id} />}
            <div className="actions">
              {t.examples.map((_, j) => (
                <button
                  key={j}
                  className="token"
                  aria-pressed={sample === j}
                  onClick={() => S(j)}
                >
                  Beispiel {j + 1}
                </button>
              ))}
            </div>
            <div className="well">
              <h3>
                {e.before}
                <mark>{e.word}</mark>
                {e.after}
                <Save text={e.sentence} />
              </h3>
              <details>
                <summary>{l("Why this form?", "Warum diese Form?")}</summary>
                <p>
                  <del>{e.wrong}</del> → {e.word} · {t.rule[i]}
                </p>
              </details>
              {!i && <p>{e.en}</p>}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h3>
              {l("Rule", "Regel")} <Save text={t.rule[i]} kind="Regel" />
            </h3>
            <p>{t.rule[i]}</p>
            <h3>{l("Watch out", "Achtung")}</h3>
            <p>{t.exception[i]}</p>
            {t.examples.slice(0, 3).map((x) => (
              <div key={x.en}>
                <del className="bad">{x.wrong}</del> →{" "}
                <b className="good">{x.word}</b> · {x.sentence}
              </div>
            ))}
          </>
        )}
        {step === 3 && (
          <>
            <h3>{q.prompt}</h3>
            <div className="actions">
              {[...q.options].sort().map((x) => (
                <Button variant="outline" key={x} onClick={() => A(x)}>
                  {x}
                </Button>
              ))}
            </div>
            {answer && (
              <p role="status">
                {answer === q.answer ? "✓" : "✗"} {q.model} · {q.explanation[i]}
              </p>
            )}
            <Go to={"/practice?topic=" + id}>Übungen →</Go>
          </>
        )}
        {step === 4 && (
          <>
            <p>{t.rule[i]}</p>
            <p>{t.practice[i]}</p>
            <div className="actions">
              <Go to={"/practice?topic=" + id}>
                {l("Practice now", "Jetzt üben")}
              </Go>
              <Button
                variant="outline"
                onClick={async () => {
                  await enqueue(q.id);
                  flash(l("In revision", "Zur Wiederholung hinzugefügt"));
                }}
              >
                {l("Add to revision", "Wiederholen")}
              </Button>
            </div>
          </>
        )}
        <div className="between">
          <Button
            variant="outline"
            disabled={!step}
            onClick={() => move(step - 1)}
          >
            ← {l("Back", "Zurück")}
          </Button>
          {step < 4 ? (
            <Button onClick={() => move(step + 1)}>
              {l("Next", "Weiter")} →
            </Button>
          ) : progress?.done ? (
            <Go to="/">✓ {l("Completed", "Fertig")}</Go>
          ) : (
            <Button
              onClick={async () => {
                await move(4, true);
                await enqueue(q.id);
              }}
            >
              {l("Complete lesson", "Abschließen")}
            </Button>
          )}
        </div>
      </section>
      <p>
        {t.origin === "PDF"
          ? l("Adapted summary", "Zusammenfassung") +
            " · " +
            t.sources.join(" · ")
          : l("Independent lesson", "Eigene Lektion")}{" "}
        · {l("Original examples and exercises", "Eigene Beispiele und Übungen")}
      </p>
      <div className="actions">
        {[...t.prerequisites, ...t.related].map((x) => (
          <Link key={x} to={"/lesson/" + x}>
            {byId[x].title} →
          </Link>
        ))}
      </div>
    </div>
  );
}
