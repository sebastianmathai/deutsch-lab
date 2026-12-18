import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { byId, type Item } from "../content";
import { day, schedule } from "../engines/metrics";
const str = z.string(),
  n = z.number().nonnegative(),
  bool = z.boolean(),
  date = z.iso.date();
const topic = str.refine((x) => Object.hasOwn(byId, x)),
  qid = str.refine(
    (x) =>
      Object.hasOwn(byId, x.split("-")[0]) &&
      byId[x.split("-")[0]].exercises.includes(x),
  );
const prefs = z.object({
  id: z.literal("user"),
  name: str.max(40),
  dark: bool,
  de: bool,
  goal: n.int().min(5).max(240),
  min: n.int().min(3),
  reviews: n.int().positive(),
  intervals: n
    .int()
    .max(3650)
    .array()
    .min(3)
    .refine((a) => a[0] === 0 && a.every((x, i) => !i || x > a[i - 1])),
});
export const changeThresholds = prefs;
export type Prefs = z.infer<typeof prefs>;
export const defaults: Prefs = {
  id: "user",
  name: "",
  dark: false,
  de: false,
  goal: 15,
  min: 10,
  reviews: 2,
  intervals: [0, 1, 3, 7, 14, 30, 60],
};
const note = z.object({ id: str, kind: str, text: str, tags: str, back: str });
const schemas = {
  preferences: prefs,
  progress: z.object({
    id: topic,
    step: n.int().max(4),
    date,
    done: bool,
    time: n,
  }),
  attempts: z.object({
    id: str,
    session: n.optional(),
    topic,
    q: qid,
    answer: str,
    key: str,
    prompt: str,
    reason: str,
    category: str,
    type: str,
    time: n,
    date,
    ok: bool,
    retry: bool,
    self: bool,
    review: bool,
    delayed: bool,
    seconds: n,
    rating: n.nullable(),
  }),
  sessions: z.object({ id: str, date, seconds: n, path: str }),
  mistakes: z.object({
    id: qid,
    date,
    count: n,
    understood: bool,
    answer: str,
    category: str,
  }),
  reviews: z.object({
    id: qid,
    due: date,
    last: date,
    level: n.int(),
    rating: n,
  }),
  bookmarks: z.object({ id: topic }),
  notes: note,
  flashcards: note,
  goals: z.object({ id: date, minutes: n }),
  achievements: z.object({ id: str, date }),
  versions: z.object({ id: str, version: n }),
  quiz: z
    .object({
      id: z.literal("active"),
      session: n.optional(),
      ids: qid.array().nonempty(),
      index: n.int(),
      mode: str,
      deadline: n,
      started: n,
      answer: str,
      feedback: bool,
      retry: bool,
      correct: n,
      ok: bool,
    })
    .refine((x) => x.index <= x.ids.length),
};
type Data = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]>[] };
export type Attempt = Data["attempts"][number];
export type Review = Data["reviews"][number];
export type Quiz = Data["quiz"][number];
export const names = Object.keys(schemas) as (keyof Data)[];
export function openDB(name: string) {
  const db = new Dexie(name) as Dexie & {
    [K in keyof Data]: Table<Data[K][number], string>;
  };
  db.version(1).stores({
    preferences: "id",
    attempts: "id,topic,date",
    notes: "id",
  });
  db.version(2)
    .stores({
      ...Object.fromEntries(names.map((k) => [k, "id"])),
      attempts: "id,topic,date,q",
      reviews: "id,due",
      sessions: "id,date",
    })
    .upgrade((tx) =>
      tx
        .table("preferences")
        .toCollection()
        .modify((x) => Object.assign(x, { ...defaults, ...x })),
    );
  return db;
}
export const db = openDB("DeutschLab");
export async function readAll(database = db): Promise<Data> {
  return database.transaction(
    "r",
    database.tables,
    async () =>
      Object.fromEntries(
        await Promise.all(
          names.map(async (k) => [k, await database.table(k).toArray()]),
        ),
      ) as Data,
  );
}
export async function restore(value: unknown, database = db) {
  const raw = z
    .object({ version: z.literal(2), data: z.record(z.string(), z.unknown()) })
    .parse(value);
  const rows = names.map(
    (k) => [k, schemas[k].array().parse(raw.data[k])] as const,
  );
  const data = Object.fromEntries(rows) as Data;
  if (
    data.attempts.some((x) => !x.q.startsWith(x.topic + "-")) ||
    data.reviews.some((x) => x.rating > 3) ||
    data.quiz.some((x) => x.correct > x.ids.length)
  )
    throw Error("Inconsistent records");
  await database.transaction("rw", database.tables, async () => {
    for (const [k, list] of rows) {
      await database.table(k).clear();
      await database.table(k).bulkAdd(list);
    }
  });
}
export async function reset() {
  await db.transaction("rw", db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}
export function download(name: string, data: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], {
      type: name.endsWith("csv") ? "text/csv" : "application/json",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export async function backup() {
  download(
    "DeutschLab-backup-" + Date.now() + ".json",
    JSON.stringify({ version: 2, data: await readAll() }),
  );
}
export const uid = () => crypto.randomUUID();
export async function save(kind: string, text: string, tags = "", back = "") {
  await (back ? db.flashcards : db.notes).put({
    id: uid(),
    kind,
    text,
    tags,
    back,
  });
}
export async function enqueue(id: string) {
  if (!(await db.reviews.get(id)))
    await db.reviews.put(schedule(id, undefined, 0, defaults.intervals));
}
export async function record(
  q: Item,
  quiz: Quiz,
  ok: boolean,
  p: Prefs,
  rating: number | null,
) {
  const answer = quiz.answer,
    dateToday = day(),
    time = Date.now(),
    id = q.id;
  await db.transaction(
    "rw",
    [db.attempts, db.mistakes, db.reviews, db.quiz, db.achievements],
    async () => {
      const last = await db.reviews.get(id),
        mistake = await db.mistakes.get(id);
      const review =
        quiz.mode === "Revision" && !!last && last.due <= dateToday;
      const category =
        answer !== q.answer && answer.toLowerCase() === q.answer.toLowerCase()
          ? "Großschreibung"
          : q.category;
      await db.attempts.add({
        id: uid(),
        session: quiz.session,
        topic: q.topic,
        q: id,
        answer,
        key: q.answer,
        prompt: q.prompt,
        reason: q.explanation[+p.de],
        category,
        type: q.type,
        time,
        date: dateToday,
        ok,
        retry: quiz.retry,
        self: q.self,
        review,
        delayed: review && last!.last < dateToday,
        seconds: Math.max(0, (time - quiz.started) / 1000),
        rating: review && !ok ? 0 : rating,
      });
      if (!ok)
        await db.mistakes.put({
          id,
          date: dateToday,
          count: (mistake?.count ?? 0) + 1,
          answer,
          category,
          understood: false,
        });
      else if (review && mistake)
        await db.mistakes.update(id, { understood: true });
      if (!ok || review || rating !== null)
        await db.reviews.put(
          schedule(id, last, !ok ? 0 : (rating ?? 2), p.intervals),
        );
      if (ok && !q.self && !(await db.achievements.get("first-correct")))
        await db.achievements.put({ id: "first-correct", date: dateToday });
      await db.quiz.put({
        ...quiz,
        feedback: true,
        ok,
        correct: quiz.correct + (ok && !quiz.retry ? 1 : 0),
      });
    },
  );
}
