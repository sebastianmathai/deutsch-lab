import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Clock,
  BookOpen,
  Pencil,
  MessageCircle,
  ChevronRight,
  Check,
  ChartNoAxesColumn,
  Star,
  History,
} from "lucide-react";
import { useStats, useLang, usePrefs, change, type Stats } from "../state";
import { accuracy, day, first, pct, range, shift } from "../engines/metrics";
import { Go } from "../components/shared";
import { topics } from "../content";
export const minutes = (s: Stats, d: string) =>
  Math.floor(
    s.sessions.reduce((n, x) => n + (x.date === d ? x.seconds : 0), 0) / 60,
  );
export function Heat({ s, dates }: { s: Stats; dates: string[] }) {
  return (
    <div className="heat">
      {dates.map((d) => (
        <Link
          key={d}
          to={"/analytics?date=" + d}
          title={d + " · " + minutes(s, d) + " min"}
          aria-label={d + " · " + minutes(s, d) + " min"}
          style={{
            background: s.dates.has(d) ? "var(--accent)" : "var(--soft)",
            opacity: s.dates.has(d)
              ? Math.min(1, 0.55 + minutes(s, d) / 30)
              : 1,
          }}
        />
      ))}
    </div>
  );
}
export default function Dashboard() {
  const s = useStats(),
    l = useLang(),
    p = usePrefs(),
    t = s.next,
    today = day(),
    done = minutes(s, today),
    weak = s.weak[0],
    goal = p.goal;
  const week = range(
      7,
      shift(today, 6 - ((new Date(today).getUTCDay() + 6) % 7)),
    ),
    started = s.progress.some((x) => x.id === t.id);
  const plan: [typeof Pencil, string, string, string, number][] = [];
  if (s.due.length)
    plan.push([
      History,
      l("Review due questions", "Fällige Fragen"),
      s.due.length + " Übungen",
      "/practice?mode=Revision",
      2,
    ]);
  if (weak)
    plan.push([
      Pencil,
      l("Focus on mistakes", "Schwachstellen"),
      weak.t.title,
      "/practice?topic=" + weak.t.id,
      2,
    ]);
  plan.push(
    [
      BookOpen,
      l("Learn the rule", "Regel lernen"),
      l(
        t.id === "wechsel"
          ? "Understand how Wechselpräpositionen work."
          : "Explore " + t.title + " in context.",
        t.title + " verstehen.",
      ),
      "/lesson/" + t.id,
      5,
    ],
    [
      Pencil,
      l("Practice with exercises", "Übungen lösen"),
      l("Apply the rule in typical sentences.", "Die Regel im Satz anwenden."),
      "/practice?topic=" + t.id,
      goal > 20 ? 5 : 7,
    ],
  );
  if (goal > 20 || (s.attempts.length > 0 && goal >= 15))
    plan.push([
      Pencil,
      l("Mixed practice", "Gemischte Übungen"),
      "A1 – C1",
      "/practice?mode=Mix",
      4,
    ]);
  plan.push([
    MessageCircle,
    l("Use it in context", "Im Alltag anwenden"),
    l(
      t.id === "wechsel"
        ? "See and hear the prepositions in real-life examples."
        : "Listen and repeat in a real-life situation.",
      "Hören und nachsprechen.",
    ),
    "/speaking?topic=" + t.id,
    3,
  ]);
  let remaining = goal;
  const total = plan.reduce((n, x) => n + x[4], 0);
  const metrics = [
    s.progress.filter((x) => x.done).length,
    s.attempts.length,
    s.stats.filter((x) => x.mastered).length,
    s.due.length,
  ];
  return (
    <div className="stack dashboard">
      <div className="between">
        <h1>Guten Tag{p.name ? ", " + p.name : ""}! 👋</h1>
        <span className="date">
          <Calendar />
          {new Date(today).toLocaleDateString(p.de ? "de-DE" : "en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
        </span>
      </div>
      <div className="hero">
        <h2>{t.title}</h2>
        <p>{t.summary[+p.de]}</p>
        <Go to={"/lesson/" + t.id}>
          {started
            ? l("Continue learning", "Weiterlernen")
            : l("Start lesson", "Lektion starten")}{" "}
          <ArrowRight />
        </Go>
      </div>
      <div className="split">
        <section>
          <div className="between">
            <h2>{l("Today’s plan", "Tagesplan")}</h2>
            <label className="duration">
              <Clock />
              <select
                aria-label="Tagesziel"
                value={goal}
                onChange={(e) => {
                  const n = Number(
                    e.target.value || prompt("Minuten (5–240)", String(goal)),
                  );
                  if (Number.isInteger(n) && n >= 5 && n <= 240)
                    void change({ goal: n });
                }}
              >
                {Array.from(new Set([10, 15, 30, 45, 60, goal]))
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option value={n} key={n}>
                      {n} min
                    </option>
                  ))}
                <option value="">{l("Custom", "Eigene Zeit")}</option>
              </select>
            </label>
          </div>
          <p>
            {l(
              "A short, focused plan to keep your German moving forward.",
              "Jeden Tag ein Stück weiter.",
            )}
          </p>
          <div className="plan">
            {plan.map(([I, title, sub, url, weight], i) => {
              const n =
                i === plan.length - 1
                  ? remaining
                  : Math.max(
                      1,
                      Math.min(
                        remaining - (plan.length - 1 - i),
                        Math.round((weight * goal) / total),
                      ),
                    );
              remaining -= n;
              return (
                <Link
                  key={url}
                  className="row"
                  to={
                    url +
                    (url.startsWith("/practice")
                      ? "&count=" + Math.max(1, Math.round(n * 1.5))
                      : "")
                  }
                >
                  <i
                    className={
                      "tile c" +
                      (I === Pencil
                        ? 1
                        : I === MessageCircle
                          ? 3
                          : I === History
                            ? 2
                            : 0)
                    }
                  >
                    <I />
                  </i>
                  <div className="flex-1">
                    <h3>{title}</h3>
                    <p>{sub}</p>
                  </div>
                  <small>{n} min</small>
                  <ChevronRight />
                </Link>
              );
            })}
          </div>
        </section>
        <section className="goal">
          <h2>{l("Daily goal", "Tagesziel")}</h2>
          <p>
            {l(
              "Stay consistent and build your German, one day at a time.",
              "Mit jedem Tag ein bisschen besser.",
            )}
          </p>
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(var(--accent) " +
                Math.min(100, (done / goal) * 100) +
                "%, var(--track) 0)",
            }}
          >
            <div>
              <b>
                {done}/{goal}
              </b>
              min
            </div>
          </div>
          <div className="between">
            {week.map((d) => (
              <Link
                key={d}
                title={d + " · " + minutes(s, d) + " min"}
                to={"/analytics?date=" + d}
              >
                {new Date(d).toLocaleDateString(p.de ? "de" : "en", {
                  weekday: "short",
                  timeZone: "UTC",
                })}
                <i
                  className={
                    (d === today ? "today " : "") +
                    (s.dates.has(d) ? "activeDay" : "")
                  }
                />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section>
        <h2>{l("Your progress", "Fortschritt")}</h2>
        <p>{l("Your learning at a glance.", "Dein Lernen im Überblick.")}</p>
        <div className="metrics">
          {[BookOpen, Check, ChartNoAxesColumn, Star].map((I, i) => (
            <Link
              key={i}
              to={["/roadmap", "/analytics", "/analytics", "/revision"][i]}
            >
              <i className={"tile c" + i}>
                <I />
              </i>
              <div>
                <h2>{metrics[i]}</h2>
                <p>
                  {
                    [
                      l("Lessons completed", "Lektionen fertig"),
                      l("Exercises done", "Übungen"),
                      l("Topics mastered", "Gemeistert"),
                      l("Due for revision", "Fällig"),
                    ][i]
                  }
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <div className="split">
        <section>
          <h2>{l("Weekly activity", "Wochenaktivität")}</h2>
          <p>
            {pct(accuracy(first(s.attempts)))} {l("accuracy", "richtig")} ·{" "}
            {Math.floor(s.sessions.reduce((n, x) => n + x.seconds, 0) / 60)} min
            · {metrics[0]}/{topics.length} {l("complete", "fertig")}
          </p>
          <div className="bars">
            {week.map((d) => (
              <Link key={d} to={"/analytics?date=" + d}>
                {minutes(s, d)}m
                <i
                  style={{
                    height:
                      3 +
                      (75 * minutes(s, d)) /
                        Math.max(1, ...week.map((x) => minutes(s, x))),
                  }}
                />
                {d.slice(-2)}
              </Link>
            ))}
          </div>
          <Heat s={s} dates={range(84)} />
        </section>
        <section>
          <h2>{l("Recommended", "Empfohlen")}</h2>
          <Link className="row" to={"/lesson/" + t.id}>
            {t.title}
            <ArrowRight />
          </Link>
          {weak ? (
            <Go to={"/practice?topic=" + weak.t.id}>
              {weak.t.title} · {pct(weak.recent)}
            </Go>
          ) : (
            <p>
              {l(
                "Answer questions to discover weak topics.",
                "Übungen zeigen deine Schwachstellen.",
              )}
            </p>
          )}
          <h3 className="mt-4">{l("Recently studied", "Zuletzt gelernt")}</h3>
          {s.recent.slice(0, 3).map((x) => (
            <Link className="row" to={"/lesson/" + x.id} key={x.id}>
              {s.stats.find((y) => y.t.id === x.id)?.t.title}
            </Link>
          ))}
          {!s.recent.length && (
            <Link to="/roadmap">
              {l("Find your starting point", "Einstieg finden")} →
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
