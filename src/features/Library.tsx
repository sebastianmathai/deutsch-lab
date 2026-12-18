import { useState } from "react";
import { Link } from "react-router-dom";
import { Select, Go } from "../components/shared";
import { useLang, useStats, usePrefs } from "../state";
import { byId, levels, topics } from "../content";
import { pct } from "../engines/metrics";
export default function Library({ roadmap = false }: { roadmap?: boolean }) {
  const l = useLang(),
    s = useStats(),
    p = usePrefs(),
    [filters, set] = useState<string[]>([]),
    [q, Q] = useState("");
  const labels = [
    l("Level", "Stufe"),
    l("Difficulty", "Aufwand"),
    l("Category", "Bereich"),
    l("Status", "Status"),
    l("Mastery", "Beherrschung"),
    l("Saved", "Gespeichert"),
    l("Revision", "Wiederholung"),
    l("Completion", "Abschluss"),
  ];
  const rows = s.stats
    .map((x) => ({
      ...x,
      values: [
        x.t.level,
        String(x.t.difficulty),
        x.t.category,
        x.due
          ? "Wiederholen"
          : x.mastered
            ? "Gemeistert"
            : x.a.length
              ? "In Übung"
              : x.progress
                ? "Begonnen"
                : "Neu",
        x.band,
        s.bookmarks.some((b) => b.id === x.t.id) ? "★" : "–",
        x.due ? "Fällig" : "–",
        x.progress?.done ? "Fertig" : "Offen",
      ],
    }))
    .filter(
      (x) =>
        x.values.every((v, i) => !filters[i] || v === filters[i]) &&
        (x.t.title + x.t.english).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => a.t.level.localeCompare(b.t.level));
  return (
    <div className="stack">
      <h1>
        {roadmap
          ? l("Learning Roadmap", "Lernpfad")
          : l("Grammar Library", "Grammatik")}
      </h1>
      {roadmap && (
        <section className="stack">
          <p>
            {l(
              "Start anywhere. Suggested levels follow the books. The diagnostic is informal and does not certify a CEFR level.",
              "Freier Einstieg. Die Stufen orientieren sich an den Büchern. Der Test ist keine offizielle Einstufung.",
            )}
          </p>
          <Go to="/practice?mode=Diagnose">
            {l("Take diagnostic", "Einstiegstest")}
          </Go>
        </section>
      )}
      <section className="stack">
        <input
          aria-label="Suche"
          placeholder="Deutsch / English"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <div className="fields">
          {[
            levels,
            ["1", "2", "3", "4", "5"],
            [...new Set(topics.map((t) => t.category))],
            ["Neu", "Begonnen", "In Übung", "Wiederholen", "Gemeistert"],
            [
              "Zu wenig Daten",
              "Übungsbedarf",
              "Im Aufbau",
              "Fortschritt",
              "Stark",
              "Gemeistert",
            ],
            ["★"],
            ["Fällig"],
            ["Fertig", "Offen"],
          ].map((options, i) => (
            <Select
              key={i}
              label={labels[i]}
              value={filters[i] || "Alle"}
              options={["Alle", ...options]}
              set={(v) =>
                set(
                  labels.map((_, j) =>
                    i === j ? (v === "Alle" ? "" : v) : filters[j],
                  ),
                )
              }
            />
          ))}
        </div>
      </section>
      <section>
        {rows.map(({ t, values, score, progress, recent }, i) => (
          <div className="row" key={t.id}>
            <small>
              {roadmap ? i + 1 + ". " : ""}
              {t.level}
            </small>
            <div className="flex-1">
              <Link to={"/lesson/" + t.id}>
                <h3>
                  {t.title} {progress?.done ? "✓" : ""}
                </h3>
              </Link>
              <p>
                {!p.de && t.english + " · "}
                {values[3]} · {pct(score)}{" "}
                {recent !== null && recent < 70 ? " · Übungsbedarf" : ""}
              </p>
              {roadmap &&
                t.prerequisites.map((x) => (
                  <Link key={x} to={"/lesson/" + x}>
                    ← {byId[x].title}{" "}
                  </Link>
                ))}
            </div>
            <Go outline to={"/practice?topic=" + t.id}>
              Üben
            </Go>
          </div>
        ))}
        {!rows.length && "Keine Treffer"}
      </section>
    </div>
  );
}
