import { create } from "zustand";
import { useLiveQuery } from "dexie-react-hooks";
import { db, defaults, type Prefs } from "./database";
import { day, mastery, streak } from "./engines/metrics";
import { topics, byId } from "./content";
export const useUI = create(() => ({
  prefs: defaults,
  menu: false,
  message: "",
}));
export const usePrefs = () => useUI((s) => s.prefs);
export function useLang() {
  const de = usePrefs().de;
  return (en: string, german: string) => (de ? german : en);
}
export function flash(message: string) {
  useUI.setState({ message });
  setTimeout(() => {
    if (useUI.getState().message === message) useUI.setState({ message: "" });
  }, 2500);
}
export async function change(values: Partial<Prefs>) {
  const prefs = { ...useUI.getState().prefs, ...values };
  useUI.setState({ prefs });
  await db.preferences.put(prefs);
  await db.goals.put({ id: day(), minutes: prefs.goal });
}
export function useStats() {
  const p = usePrefs();
  const attempts =
    useLiveQuery(() => db.attempts.orderBy("date").toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const progress = useLiveQuery(() => db.progress.toArray(), []) ?? [];
  const reviews = useLiveQuery(() => db.reviews.toArray(), []) ?? [];
  const mistakes = useLiveQuery(() => db.mistakes.toArray(), []) ?? [];
  const bookmarks = useLiveQuery(() => db.bookmarks.toArray(), []) ?? [];
  const dates = new Set(
    [...attempts, ...sessions, ...progress].map((x) => x.date),
  );
  const today = day();
  const due = reviews.filter((x) => x.due <= today);
  const stats = topics.map((t) => ({
    ...mastery(t, attempts, p.min, p.reviews),
    t,
    progress: progress.find((x) => x.id === t.id),
    due: due.filter((x) => x.id.startsWith(t.id + "-")).length,
  }));
  const weak = stats
    .filter((x) => x.a.some((y) => !y.ok) && (x.recent ?? 100) < 80)
    .sort((a, b) => a.recent! - b.recent!);
  due.sort(
    (a, b) => a.due.localeCompare(b.due) || priority(b.id) - priority(a.id),
  );
  function priority(id: string) {
    return (
      (mistakes.find((m) => m.id === id)?.count ?? 0) +
      (weak.some((s) => id.startsWith(s.t.id + "-")) ? 2 : 0)
    );
  }
  const recent = [...progress].sort((a, b) => b.time - a.time);
  const next =
    byId[recent.find((x) => !x.done)?.id ?? ""] ??
    (progress.some((x) => x.id === "wechsel")
      ? (stats.find((x) => !x.progress?.done && x.t.level === "B2")?.t ??
        stats.find((x) => !x.progress?.done)?.t)
      : byId.wechsel) ??
    weak[0]?.t ??
    topics[0];
  return {
    dates,
    streak: streak(dates),
    attempts,
    sessions,
    progress,
    reviews,
    mistakes,
    bookmarks,
    stats,
    weak,
    due,
    recent,
    next,
  };
}
export type Stats = ReturnType<typeof useStats>;
