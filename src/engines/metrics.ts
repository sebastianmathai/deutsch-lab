import type { Item, Topic } from "../content";
import { graded } from "../content";
import type { Attempt, Review } from "../database";
const berlin = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });
export function day(d = new Date()) {
  return berlin.format(d);
}
export function shift(date: string, n: number) {
  const d = new Date(date + "T12:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const range = (n: number, end = day()) =>
  Array.from({ length: n }, (_, i) => shift(end, i - n + 1));
export function streak(days: Set<string>, now = day()) {
  let d = days.has(now) ? now : shift(now, -1),
    n = 0;
  while (days.has(d)) {
    n++;
    d = shift(d, -1);
  }
  return n;
}
export const ratings = ["Again", "Hard", "Good", "Easy"];
export function schedule(
  id: string,
  last: Review | undefined,
  rating: number,
  intervals: number[],
  now = day(),
): Review {
  const level = Math.min(
    intervals.length - 1,
    rating === 0
      ? 0
      : rating === 1
        ? Math.max(1, (last?.level ?? 0) - 1)
        : (last?.level ?? 0) + rating - 1,
  );
  return { id, level, due: shift(now, intervals[level]), last: now, rating };
}
export const normalize = (s: string) =>
  s.normalize("NFC").trim().replace(/\s+/gu, " ");
export function matches(q: Item, value: string) {
  const key = (s: string) =>
    normalize(s).replace(
      ["Umformung", "Hören", "Satzbau"].includes(q.type) ? /\.$/ : /$/,
      "",
    );
  return [q.answer, ...q.alternatives].some((a) => key(a) === key(value));
}
export const first = (a: Attempt[]) => a.filter((x) => !x.retry && !x.self);
export const percent = (n: number, d: number) =>
  d ? Math.round((n * 100) / d) : null;
export const accuracy = (a: Attempt[]) =>
  percent(a.filter((x) => x.ok).length, a.length);
export const pct = (v: number | null) => (v == null ? "—" : v + "%");
export function mastery(t: Topic, all: Attempt[], min = 10, reviews = 2) {
  const a = first(all)
      .filter((x) => x.topic === t.id)
      .sort((a, b) => a.time - b.time),
    recent = accuracy(a.slice(-30)),
    delayed = a.filter((x) => x.review && x.delayed),
    retention = accuracy(delayed),
    ids = new Set(a.map((x) => x.q)),
    pool = a.length ? graded(t) : [],
    count = pool.filter((x) => ids.has(x.id)).length,
    coverage = percent(count, pool.length) ?? 0;
  const score =
    count < 3 || recent === null
      ? null
      : Math.round(
          (recent * 5 + (retention ?? 0) * 3 + coverage * 2) /
            (retention === null ? 7 : 10),
        );
  const mastered =
    (score ?? 0) >= 90 &&
    count >= min &&
    delayed.filter((x) => x.ok).length >= reviews;
  const band =
    score === null
      ? "Zu wenig Daten"
      : mastered
        ? "Gemeistert"
        : score >= 80
          ? "Stark"
          : score >= 60
            ? "Fortschritt"
            : score >= 40
              ? "Im Aufbau"
              : "Übungsbedarf";
  return { score, count, coverage, retention, recent, mastered, band, a };
}
export function target(
  total: number,
  correct: number,
  goal: number,
  days: number,
  planned: number,
) {
  if (
    ![total, correct, days, planned, goal].every(Number.isSafeInteger) ||
    correct < 0 ||
    correct > total ||
    goal < 1 ||
    goal > 100 ||
    days < 1 ||
    planned < 0 ||
    !Number.isFinite(goal)
  )
    return null;
  const need =
    goal === 100
      ? total === correct
        ? 0
        : Infinity
      : Math.max(0, Math.ceil((goal * total - 100 * correct) / (100 - goal)));
  const left = Math.max(planned - total, need, total ? 0 : 1);
  return {
    need: Math.max(need, total ? 0 : 1),
    left,
    perDay: Math.ceil(left / days),
    correct: Math.max(0, Math.ceil(((total + left) * goal) / 100) - correct),
  };
}
