import { byId, topics, questions, schema } from "../src/content/index";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const ids = new Set<string>();
assert.equal(Object.keys(byId).length, topics.length);
for (const t of topics) {
  schema.parse(t);
  assert(t.review !== "draft");
  assert((t.origin === "PDF") === t.sources.length > 0, t.id);
  assert.equal(
    new Set(t.examples.map((e) => e.sentence)).size,
    t.examples.length,
  );
  for (const e of t.examples) {
    assert(e.wrong !== e.word);
    assert(e.sentence === e.sentence.normalize("NFC"));
  }
  for (const id of [...t.prerequisites, ...t.related]) assert(byId[id], id);
  for (const ref of t.sources) assert(/^[ABC][12]\.\d+$/.test(ref));
  const list = questions(t.id);
  assert(list.length >= 15);
  for (const q of list) {
    assert(!ids.has(q.id), q.id);
    ids.add(q.id);
    assert(q.options.length === new Set(q.options).size, q.id);
    if (q.options.length) assert(q.options.includes(q.answer), q.id);
    assert(!q.model.includes("undefined"), q.id);
  }
}
console.log(
  topics.length,
  "topics",
  ids.size,
  "items",
  topics.filter((x) => x.origin === "Original").length,
  "independent",
);
const path = "private-sources/extracted/inventory.json";
if (process.argv.includes("--coverage")) {
  console.table(
    topics.map((t) => ({
      topic: t.title,
      refs: t.sources.join(" "),
      items: t.exercises.length,
    })),
  );
  if (existsSync(path)) {
    const docs = JSON.parse(readFileSync(path, "utf8")).documents as {
      name: string;
      chapters: [number, string, number][];
    }[];
    const rows = docs.flatMap((d) =>
      d.chapters.map(([depth, title, page]) => {
        const level = d.name.split(/[\\/]/).at(-1)!.slice(0, 2).toUpperCase();
        const hits = topics
          .filter((t) => t.sources.includes(level + "." + page))
          .map((t) => t.id);
        return (
          "- [ ] " +
          level +
          " p." +
          page +
          " · " +
          depth +
          " · " +
          title +
          " — " +
          (hits.length
            ? "partial, check " + hits.join(", ")
            : "unmapped, check neighboring pages")
        );
      }),
    );
    writeFileSync("private-sources/extracted/chapters.md", rows.join("\n"));
    console.log(
      rows.length,
      "headings,",
      rows.filter((r) => r.includes("unmapped")).length,
      "without direct references",
    );
  }
}
