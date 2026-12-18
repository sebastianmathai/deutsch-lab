import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
  XAxis,
  YAxis,
  PolarRadiusAxis,
} from "recharts";
import {
  pct,
  first,
  accuracy,
  day,
  range,
  shift,
  mastery,
  percent,
} from "../engines/metrics";
import { useStats, useLang, usePrefs } from "../state";
import { topics, levels, byId } from "../content";
import { Go, Select } from "../components/shared";
import { Heat } from "./Dashboard";
type Point = { name: string; value: number | null; url: string };
function Chart({
  title,
  data,
  kind = "line",
  unit = "%",
}: {
  title: string;
  data: Point[];
  kind?: string;
  unit?: string;
}) {
  const l = useLang(),
    points = data.filter((d) => d.value !== null),
    [focus, F] = useState<Point>();
  const axes = (
    <>
      <XAxis dataKey="name" minTickGap={24} fontSize={11} />
      <YAxis
        width={34}
        domain={unit === "%" ? [0, 100] : [0, "auto"]}
        fontSize={12}
      />
    </>
  );
  const tip = (
    <Tooltip
      contentStyle={{ background: "var(--panel)", borderColor: "var(--line)" }}
    />
  );
  return (
    <section className="stack">
      <h3>{title}</h3>
      {points.length ? (
        <>
          <div style={{ width: "100%", height: 216 }}>
            <ResponsiveContainer
              minWidth={1}
              minHeight={1}
              initialDimension={{ width: 300, height: 216 }}
            >
              {kind === "radar" ? (
                <RadarChart
                  data={points}
                  outerRadius="62%"
                  onClick={(x) => F(points[Number(x.activeTooltipIndex)])}
                >
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" fontSize={11} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} />
                  {tip}
                  <Radar
                    name={title}
                    dataKey="value"
                    stroke="var(--accent)"
                    fill="var(--accent)"
                    fillOpacity={0.3}
                  />
                </RadarChart>
              ) : kind === "bar" ? (
                <BarChart
                  data={points}
                  onClick={(x) => F(points[Number(x.activeTooltipIndex)])}
                >
                  {axes}
                  {tip}
                  <Bar
                    dataKey="value"
                    name={title}
                    fill="var(--accent)"
                    radius={5}
                    maxBarSize={55}
                  />
                </BarChart>
              ) : (
                <LineChart
                  data={points}
                  onClick={(x) => F(points[Number(x.activeTooltipIndex)])}
                >
                  {axes}
                  {tip}
                  <Line
                    dataKey="value"
                    name={title}
                    stroke="var(--accent)"
                    strokeWidth={3}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
          {focus && points.some((x) => x.name === focus.name) && (
            <Link to={focus.url}>
              {focus.name} · {focus.value}
              {unit} →
            </Link>
          )}
          <details>
            <summary>
              {l("View data and practice", "Daten und Übungen")} (
              {points.length})
            </summary>
            {points.map((d) => (
              <Link className="row" key={d.name} to={d.url}>
                {d.name} · {d.value}
                {unit} →
              </Link>
            ))}
          </details>
        </>
      ) : (
        <p>{l("No evidence yet", "Noch keine Daten")}</p>
      )}
    </section>
  );
}
export default function Analytics() {
  const [params] = useSearchParams(),
    d = params.get("date"),
    [filter, set] = useState(d ? "Zeitraum" : "30 Tage"),
    [start, A] = useState(d || day()),
    [end, B] = useState(d || day()),
    [topic, T] = useState("Alle"),
    s = useStats(),
    p = usePrefs(),
    l = useLang();
  const low =
      filter === "Alle"
        ? [...s.dates].sort()[0] || day()
        : filter === "Zeitraum"
          ? start
          : shift(day(), 1 - (parseInt(filter) || 1)),
    high = filter === "Zeitraum" ? end : day();
  const inside = (x: { date: string }) => x.date >= low && x.date <= high;
  const all = s.attempts
      .filter(
        (x) => inside(x) && (topic === "Alle" || byId[x.topic].title === topic),
      )
      .sort((a, b) => a.time - b.time),
    a = first(all),
    review = a.filter((x) => x.review),
    retry = all.filter((x) => x.retry && !x.self),
    errors = a.filter((x) => !x.ok);
  const dates = [...s.dates].filter((date) => inside({ date })).sort();
  const trend = dates.map((name) => ({
    name,
    value: accuracy(a.filter((x) => x.date === name)),
    url: "/analytics?date=" + name,
  }));
  const stats = topics
    .filter((t) => topic === "Alle" || topic === t.title)
    .map((t) => ({ t, ...mastery(t, a, p.min, p.reviews) }))
    .filter((x) => x.a.length)
    .sort((a, b) => a.recent! - b.recent!);
  const points = stats.map((x) => ({
    name: x.t.title,
    value: accuracy(x.a),
    url: "/practice?topic=" + x.t.id,
  }));
  const weak = stats.find((x) => x.recent! < 80),
    best = stats.at(-1);
  const grouped = (key: "category" | "type", mistakes = false) =>
    [...new Set((mistakes ? errors : a).map((x) => x[key]))].map((name) => {
      const xs = (mistakes ? errors : a).filter((x) => x[key] === name);
      return {
        name,
        value: mistakes ? xs.length : accuracy(xs),
        url: "/practice?topic=" + xs[0].topic,
      };
    });
  const time = dates.map((name) => ({
    name,
    value: +(
      s.sessions
        .filter((x) => x.date === name)
        .reduce((n, x) => n + x.seconds, 0) / 60
    ).toFixed(1),
    url: "/analytics?date=" + name,
  }));
  const heatDays =
    Math.max(
      0,
      Math.min(366, 1 + (Date.parse(high) - Date.parse(low)) / 86400000),
    ) || 0;
  const attempted = all.length;
  const missed = weak?.a.slice(-30).filter((x) => !x.ok) ?? [];
  const recurring = Array.from(new Set(missed.map((x) => x.type)))
    .map((type) => ({ type, n: missed.filter((x) => x.type === type).length }))
    .sort((a, b) => b.n - a.n)[0];
  return (
    <div className="stack">
      <h1>{l("Analytics", "Statistik")}</h1>
      <section className="stack">
        <div className="fields">
          <Select
            label="Zeitraum"
            value={filter}
            set={set}
            options={[
              "Heute",
              "7 Tage",
              "30 Tage",
              "90 Tage",
              "Alle",
              "Zeitraum",
            ]}
          />
          {filter === "Zeitraum" && (
            <>
              <label>
                Von
                <input
                  type="date"
                  value={start}
                  onChange={(e) => A(e.target.value)}
                />
              </label>
              <label>
                Bis
                <input
                  type="date"
                  value={end}
                  onChange={(e) => B(e.target.value)}
                />
              </label>
            </>
          )}
          <Select
            label="Thema · Übungen"
            options={["Alle", ...topics.map((t) => t.title)]}
            value={topic}
            set={T}
          />
        </div>
        {low > high && <p>Zeitraum prüfen</p>}
        <h2>
          {attempted} Übungen · {pct(accuracy(a))}{" "}
          {l("first try", "Erstversuch")}
        </h2>
        <p>
          {l("Retries", "Erneut")} {pct(accuracy(retry))} (n={retry.length}) ·{" "}
          {l("Review retention", "Wiederholung")} {pct(accuracy(review))} (n=
          {review.length}) · Ø{" "}
          {a.length
            ? Math.round(a.reduce((n, x) => n + x.seconds, 0) / a.length) + " s"
            : "—"}
        </p>
        {best && (
          <p>
            {l("Highest recent accuracy", "Beste Trefferquote")} ·{" "}
            {best.t.title} {pct(best.recent)} (n={Math.min(best.a.length, 30)})
          </p>
        )}
        {weak && recurring && (
          <div className="well stack">
            <p>
              {l(
                "Most errors in your last 30 first attempts",
                "Häufigste Fehler der letzten 30 Erstversuche",
              )}{" "}
              · {recurring.type} ({recurring.n})
            </p>
            <p>{weak.t.rule[+p.de]}</p>
            <Go to={"/practice?topic=" + weak.t.id + "&count=10"}>
              {weak.t.title} · {weak.a.filter((x) => x.ok).length}/
              {weak.a.length}{" "}
              {l("correct · Practice 10", "richtig · 10 Übungen")} →
            </Go>
          </div>
        )}
        {!all.length && (
          <Go to="/practice">
            {l("Practice to see your results", "Üben und Ergebnisse sehen")}
          </Go>
        )}
      </section>
      <section className="stack">
        <h2>{l("All activity", "Alle Aktivitäten")}</h2>
        <Heat s={s} dates={range(heatDays, high)} />
        <div className="actions">
          {levels.map((level) => {
            const ids = topics
              .filter((t) => t.level === level)
              .map((t) => t.id);
            const n = s.progress.filter(
              (x) => x.done && ids.includes(x.id),
            ).length;
            return (
              <Link key={level} to="/roadmap">
                {level} · {n}/{ids.length} ({pct(percent(n, ids.length))})
              </Link>
            );
          })}
        </div>
        <p>
          {l(
            "Lesson completion across all dates. Activity shows up to 366 days.",
            "Abschluss über alle Tage. Aktivität bis 366 Tage.",
          )}
        </p>
      </section>
      <div className="grid md:grid-cols-2 gap-4">
        <Chart title={l("Accuracy", "Trefferquote")} data={trend} />
        <Chart title={l("By topic", "Nach Thema")} data={points} kind="bar" />
        <Chart
          title={l("Mastery", "Beherrschung")}
          data={points.map((x, i) => ({ ...x, value: stats[i].score }))}
          kind={
            stats.filter((x) => x.score !== null).length >= 3 ? "radar" : "bar"
          }
        />
        <Chart
          title={l("Study time · all topics", "Lernzeit · alle Themen")}
          data={time}
          unit=" min"
        />
        <Chart
          title={l("Mistakes", "Fehler")}
          kind="bar"
          data={grouped("category", true)}
          unit="×"
        />
        <Chart
          title={l("Exercise type", "Aufgabentyp")}
          kind="bar"
          data={grouped("type")}
        />
      </div>
      <section className="stack">
        <h2>{l("Mastery details", "Details")}</h2>
        <p>
          {l(
            "50% last 30 first attempts, 30% delayed retention, 20% question coverage. Missing retention redistributes its weight. At least three distinct graded questions are needed.",
            "50 % letzte 30 Erstversuche, 30 % spätere Wiederholungen, 20 % Abdeckung. Ohne Wiederholung werden die Gewichte angepasst. Mindestens drei unterschiedliche Fragen nötig.",
          )}
        </p>
        {stats.map((x) => {
          const half = Math.floor(x.a.length / 2);
          return (
            <details className="well" key={x.t.id}>
              <summary>
                {x.t.title} · {pct(x.score)} · {x.band}
              </summary>
              <p>
                {pct(x.recent)} × 50 · {pct(x.retention)} × 30 ·{" "}
                {pct(x.coverage)} × 20 · {x.count} Fragen
              </p>
              <p>
                {half
                  ? l("Earlier → later", "Früher → später") +
                    " · " +
                    pct(accuracy(x.a.slice(0, half))) +
                    " → " +
                    pct(accuracy(x.a.slice(half)))
                  : "—"}
              </p>
              {x.a
                .filter((y) => !y.ok)
                .slice(-3)
                .map((y) => (
                  <p key={y.id}>
                    {y.answer} → {y.key} · {y.reason}
                  </p>
                ))}
              <Go to={"/practice?topic=" + x.t.id}>Üben</Go>
            </details>
          );
        })}
      </section>
    </div>
  );
}
