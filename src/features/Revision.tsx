import { useState } from "react";
import { useStats, useLang, usePrefs } from "../state";
import { day, range, ratings, shift } from "../engines/metrics";
import { db } from "../database";
import { byId, question } from "../content";
import { Go, Button, Save, Select } from "../components/shared";
export default function Revision() {
  const s = useStats(),
    l = useLang(),
    p = usePrefs(),
    [query, Q] = useState(""),
    [status, S] = useState("Alle"),
    [category, C] = useState("Alle"),
    [offset, O] = useState(0),
    [chosen, D] = useState(day());
  const list = s.mistakes.filter(
    (m) =>
      (category === "Alle" || m.category === category) &&
      (status === "Alle" ||
        (status === "Offen"
          ? !m.understood
          : status === "Häufig"
            ? m.count > 1
            : m.understood)) &&
      [m.category, m.answer, question(m.id).prompt, question(m.id).model]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const history = s.attempts
    .filter((x) => x.review)
    .sort((a, b) => b.time - a.time);
  return (
    <div className="stack">
      <div className="between">
        <h1>{l("Revision", "Wiederholung")}</h1>
        {s.due.length > 0 && (
          <Go to="/practice?mode=Revision">
            {l("Review now", "Jetzt wiederholen")} · {s.due.length}
          </Go>
        )}
      </div>
      <section className="stack">
        <div className="between">
          <h2>{l("Review calendar", "Kalender")}</h2>
          <div className="actions">
            <Button
              variant="outline"
              aria-label="Zurück"
              onClick={() => O(offset - 14)}
            >
              ←
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                O(0);
                D(day());
              }}
            >
              Heute
            </Button>
            <Button
              variant="outline"
              aria-label="Weiter"
              onClick={() => O(offset + 14)}
            >
              →
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {range(14, shift(day(), offset + 13)).map((d) => (
            <button
              key={d}
              title={d}
              className="token calendar"
              aria-pressed={chosen === d}
              onClick={() => D(d)}
            >
              {d.slice(-2)}.{d.slice(5, 7)}
              <br />
              <strong>{s.reviews.filter((r) => r.due === d).length}</strong>
            </button>
          ))}
        </div>
        <p>
          {l(
            "Due and overdue first. Intervals in days",
            "Fälliges zuerst. Abstände in Tagen",
          )}{" "}
          · {p.intervals.join(" → ")}
        </p>
        {!s.due.length && chosen === day() && (
          <p>
            {l(
              "Nothing due. Complete a lesson or save a practice item to begin.",
              "Nichts fällig. Schließe eine Lektion ab oder speichere eine Aufgabe.",
            )}
          </p>
        )}
        <div>
          {(chosen === day()
            ? s.due
            : s.reviews.filter((r) => r.due === chosen)
          ).map((r) => (
            <details key={r.id}>
              <summary>
                {r.due} · {question(r.id).prompt}
              </summary>
              <p>
                {question(r.id).model} · {question(r.id).explanation[+p.de]}
              </p>
            </details>
          ))}
        </div>
      </section>
      <section className="stack">
        <h2>
          {l("Mistake tracker", "Fehlerliste")} · {list.length}
        </h2>
        <div className="actions">
          {["Fehler", "Offen", "Häufig"].map((m, i) => (
            <Go key={m} outline to={"/practice?mode=" + m}>
              {l(["All mistakes", "Unresolved", "Repeated"][i], m)}
            </Go>
          ))}
        </div>
        <div className="fields">
          <label>
            Suche
            <input value={query} onChange={(e) => Q(e.target.value)} />
          </label>
          <Select
            label="Status"
            value={status}
            set={S}
            options={["Alle", "Offen", "Häufig", "Verstanden"]}
          />
          <Select
            label="Kategorie"
            value={category}
            set={C}
            options={["Alle", ...new Set(s.mistakes.map((x) => x.category))]}
          />
        </div>
        {list.map((m) => {
          const q = question(m.id),
            r = s.reviews.find((x) => x.id === m.id);
          return (
            <details key={m.id} className="well">
              <summary>
                {m.understood ? "✓ " : ""}
                {m.category} · {m.count} × · {q.prompt}
              </summary>
              <p>
                {m.date} · {m.answer} → {q.answer} · {q.model}
              </p>
              <p>{q.explanation[+p.de]}</p>
              <p>
                {s.attempts.filter((x) => x.q === q.id).length}{" "}
                {l("attempts", "Versuche")} · {l("Last review", "Zuletzt")} ·{" "}
                {history.find((x) => x.q === q.id)?.date ?? "—"} →{" "}
                {r?.due ?? "—"}
              </p>
              <div className="actions">
                <Button
                  onClick={() =>
                    db.mistakes.update(m.id, { understood: !m.understood })
                  }
                >
                  {m.understood ? "Öffnen" : "Verstanden"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    db.reviews.put({
                      id: m.id,
                      due: day(),
                      last: day(),
                      rating: 0,
                      level: 0,
                    })
                  }
                >
                  + Revision
                </Button>
                <Save kind="Fehler" text={q.prompt + " → " + q.answer} />
              </div>
            </details>
          );
        })}
      </section>
      <section>
        <h2>
          {l("Review history", "Verlauf")} · {history.length}
        </h2>
        {history.map((x) => (
          <div key={x.id} className="row">
            {x.date} · {byId[x.topic].title} · {x.ok ? "✓" : "✗"} ·{" "}
            {p.de
              ? ["Nochmal", "Schwer", "Gut", "Leicht"][
                  x.rating ?? (x.ok ? 2 : 0)
                ]
              : ratings[x.rating ?? (x.ok ? 2 : 0)]}
          </div>
        ))}
      </section>
    </div>
  );
}
