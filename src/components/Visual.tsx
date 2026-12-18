import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Select, Button } from "./shared";
import { useLang } from "../state";
import {
  cases,
  genders,
  nouns,
  types,
  article,
  phrase,
  upper,
  weak,
  strong,
  mixed,
  pronouns,
  persons,
  infinitives,
  tenses,
  conjugate,
  spatial,
  space,
  patterns,
  validOrder,
} from "../engines/grammar";
export function Pick({
  label,
  options,
  n,
  set,
}: {
  label: string;
  options: string[];
  n: number;
  set: (n: number) => void;
}) {
  return (
    <Select
      label={label}
      options={options}
      value={options[n]}
      set={(v) => set(options.indexOf(v))}
    />
  );
}
export function Cases({ topic = "" }: { topic?: string }) {
  const [ids, set] = useState([0, 10, 2]),
    [a, art] = useState([0, 0, 1]),
    [i, choose] = useState(topic === "dat" ? 1 : topic === "akk" ? 2 : 0),
    l = useLang();
  const c = [0, 2, 1],
    words = ids.map((n, j) => phrase(c[j], n, a[j])!.text);
  const block = (j: number) => (
    <button
      className={"token case" + c[j]}
      aria-pressed={i === j}
      onClick={() => choose(j)}
    >
      {j ? words[j] : upper(words[j])}
      <br />
      <small>{cases[c[j]]}</small>
    </button>
  );
  const list = i === 2 ? [2, 7, 12, 14] : [0, 1, 5, 6, 8, 10, 13];
  return (
    <div className="stack">
      <div className="actions">
        {block(0)} gibt {block(1)}
        {block(2)}.
      </div>
      <b>
        {
          [
            "Wer? · " + l("Subject", "Subjekt"),
            "Wem? · " + l("Recipient", "Empfänger"),
            "Was? · " + l("Direct object", "Direktes Objekt"),
          ][i]
        }
      </b>
      <div className="fields">
        <Pick
          label="Nomen"
          n={list.indexOf(ids[i])}
          options={list.map(
            (n) => nouns[n][0] + " · " + genders[Math.floor(n / 5)],
          )}
          set={(n) => set(ids.map((x, j) => (i === j ? list[n] : x)))}
        />
        <Pick
          label="Artikel"
          options={types.slice(0, 3)}
          n={a[i]}
          set={(n) => art(a.map((x, j) => (i === j ? n : x)))}
        />
      </div>
    </div>
  );
}
export function Position() {
  const [pre, set] = useState("auf"),
    [dest, toggle] = useState(false),
    l = useLang();
  const [x, y] = [
    [140, 46],
    [140, 145],
    [140, 20],
    [70, 104],
    [140, 100],
    [140, 61],
    [140, 110],
    [140, 89],
    [85, 89],
  ][spatial.indexOf(pre)];
  const ball = (
    <circle
      cx={x}
      cy={y}
      r={13}
      fill="#f69736"
      stroke="#923e0b"
      strokeWidth="2"
    />
  );
  return (
    <div className="stack">
      <div className="actions">
        {spatial.map((p) => (
          <button
            className="token"
            aria-pressed={p === pre}
            key={p}
            onClick={() => set(p)}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="actions">
        {["Wo? · Dativ", "Wohin? · Akkusativ"].map((s, i) => (
          <button
            className="token"
            key={s}
            aria-pressed={+dest === i}
            onClick={() => toggle(!!i)}
          >
            {s}
          </button>
        ))}
      </div>
      <svg
        role="img"
        aria-label={space(pre, dest)}
        style={{ width: "100%", height: 175 }}
        viewBox="0 0 280 165"
      >
        {pre === "hinter" && ball}
        {(pre === "zwischen" ? [28, 168] : [98]).map((a) => (
          <rect
            key={a}
            x={a}
            y="59"
            width="84"
            height="72"
            rx="6"
            fill={pre === "in" ? "#d5cfff" : "#7866db"}
            stroke="#4933a3"
            strokeWidth="2"
          />
        ))}
        {pre !== "hinter" && ball}
        {dest && (
          <>
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L10 5 L0 10Z" fill="currentColor" />
              </marker>
            </defs>
            <path
              d={"M10 24 L" + (x - 12) + " " + y}
              stroke="currentColor"
              markerEnd="url(#arrow)"
              strokeDasharray="5 4"
              strokeWidth="3"
            />
          </>
        )}
      </svg>
      <h3 className={dest ? "case1" : "case2"}>{space(pre, dest)}</h3>
      <p>
        {l(
          "A destination changes the spatial relationship. Running inside the park is still location.",
          "Ein Ziel verändert die räumliche Beziehung. Beim Laufen im Park bleibt der Ort gleich.",
        )}{" "}
        Ich laufe im Park.
      </p>
    </div>
  );
}
export function Declension({ topic = "" }: { topic?: string }) {
  const [n, set] = useState(
      ({ adj: 3, poss: 2, pron: 6 } as Record<string, number>)[topic] ?? 0,
    ),
    [sel, select] = useState(topic === "gen" ? 12 : 0);
  return (
    <div className="stack">
      <Pick
        label="Form"
        options={[
          "der",
          "ein",
          "mein",
          "Adjektiv · schwach",
          "Adjektiv · gemischt",
          "Adjektiv · stark",
          "Personalpronomen",
        ]}
        n={n}
        set={set}
      />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Kasus</th>
              {genders.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cases.map((c, i) => (
              <tr key={c}>
                <th className={"case" + i}>{c}</th>
                {genders.map((g, j) => {
                  const s =
                      n < 3
                        ? (article(i, j, n) ?? "—")
                        : [weak, mixed, strong, pronouns][n - 3][i][j],
                    base =
                      n === 6 ? "" : n >= 3 ? "gut" : ["d", "ein", "mein"][n];
                  return (
                    <td key={g}>
                      <button
                        className="token"
                        aria-pressed={sel === 4 * i + j}
                        onClick={() => select(4 * i + j)}
                      >
                        {s === "—" ? (
                          s
                        ) : (
                          <>
                            {base}
                            <mark>{s.slice(n >= 3 ? 0 : base.length)}</mark>
                          </>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <b>
        {cases[Math.floor(sel / 4)]} · {genders[sel % 4]} ·{" "}
        {n === 6
          ? pronouns[Math.floor(sel / 4)][sel % 4]
          : (phrase(
              Math.floor(sel / 4),
              [0, 5, 10, 10][sel % 4],
              [0, 1, 2, 0, 1, 3][n],
              "gut",
              sel % 4 === 3,
            )?.text ?? "Kein unbestimmter Artikel im Plural")}
      </b>
    </div>
  );
}
export function Timeline({ topic = "" }: { topic?: string }) {
  const [v, set] = useState("lernen"),
    [p, person] = useState(0),
    [t, time] = useState(
      (
        { past: 1, perfekt: 2, plus: 3, future: 4, futuretwo: 5 } as Record<
          string,
          number
        >
      )[topic] ?? 0,
    ),
    [sub, mood] = useState(false);
  return (
    <div className="stack">
      <div className="fields">
        <label>
          Verb
          <input list="verbs" value={v} onChange={(e) => set(e.target.value)} />
          <datalist id="verbs">
            {infinitives.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
        </label>
        <Pick label="Person" options={persons} n={p} set={person} />
        <Pick
          label="Modus"
          options={["Indikativ", "Konjunktiv II"]}
          n={+sub}
          set={(x) => {
            mood(!!x);
            time(0);
          }}
        />
      </div>
      <div className="actions">
        {(sub ? [0] : [3, 1, 2, 0, 4, 5]).map((i) => (
          <button
            key={i}
            className="token"
            aria-pressed={i === t}
            onClick={() => time(i)}
          >
            {tenses[i]}
          </button>
        ))}
      </div>
      {infinitives.includes(v) ? (
        <>
          <h2>
            {upper(persons[p])}{" "}
            {conjugate(v, p, t, sub).replace(
              /^(\S+)/,
              "$1" +
                (v === "sein"
                  ? " hier"
                  : v === "haben"
                    ? " Zeit"
                    : v === "werden"
                      ? " müde"
                      : ""),
            )}
            .
          </h2>
          <p>
            {sub
              ? "Irreal oder höflich · wäre, hätte oder würde + Infinitiv"
              : [
                  "Gegenwart · konjugiertes Verb",
                  "Erzählte Vergangenheit · einfache Verbform",
                  "Oft mündlich · haben/sein + Partizip II",
                  "Vor einem vergangenen Zeitpunkt · hatte/war + Partizip II",
                  "Prognose · werden + Infinitiv",
                  "Bis dahin abgeschlossen · werden + Partizip II + haben/sein",
                ][t]}
          </p>
          <table>
            <tbody>
              {persons.map((x, i) => (
                <tr key={x}>
                  <th>{x}</th>
                  <td>{conjugate(v, i, t, sub)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p>Verfügbar: {infinitives.join(", ")}</p>
      )}
    </div>
  );
}
export function Blocks({
  words,
  set,
}: {
  words: string[];
  set: (w: string[]) => void;
}) {
  const [from, pick] = useState(-1);
  function move(a: number, b: number) {
    if (a < 0 || b < 0 || b >= words.length) return;
    const next = [...words];
    next.splice(b, 0, ...next.splice(a, 1));
    set(next);
    pick(-1);
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="actions">
        {words.map((w, i) => (
          <motion.button
            type="button"
            className="token"
            layout
            key={w + words.slice(0, i).filter((x) => x === w).length}
            aria-pressed={from === i}
            draggable
            onDragStart={() => pick(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => move(from, i)}
            onClick={() => (from < 0 ? pick(i) : move(from, i))}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                move(i, i + (e.key === "ArrowLeft" ? -1 : 1));
              }
            }}
          >
            {w}
          </motion.button>
        ))}
      </div>
    </MotionConfig>
  );
}
export function Order({ topic = "" }: { topic?: string }) {
  const [sub, toggle] = useState(topic === "sub"),
    [words, set] = useState(
      topic === "sub"
        ? ["ich", "bleibe", "zu Hause", "weil", "ich", "krank", "bin"]
        : ["ich", "gehe", "heute", "zur Arbeit"],
    ),
    l = useLang();
  let s =
    upper(
      words
        .join(" ")
        .replace(/\bIch\b/, "ich")
        .replace(/\bHeute\b/, "heute")
        .replace("weil ich krank bin bleibe", "weil ich krank bin, bleibe")
        .replace("Hause weil", "Hause, weil"),
    ) + ".";
  if (sub && words[0] === "weil")
    s = upper(words.join(" ").replace("bin bleibe", "bin, bleibe")) + ".";
  return (
    <div className="stack">
      <Button
        variant="outline"
        onClick={() => {
          toggle(!sub);
          set(
            sub
              ? ["ich", "gehe", "heute", "zur Arbeit"]
              : ["ich", "bleibe", "zu Hause", "weil", "ich", "krank", "bin"],
          );
        }}
      >
        {sub ? "Hauptsatz" : "weil-Satz"}
      </Button>
      <p>
        {l(
          "Drag, tap two blocks or use arrow keys.",
          "Ziehe, tippe zwei Blöcke an oder nutze Pfeiltasten.",
        )}
      </p>
      <Blocks words={words} set={set} />
      <h3>{s}</h3>
      <p className={validOrder(s) ? "good" : "bad"}>
        {validOrder(s)
          ? "✓ " + l("Supported order", "Passende Reihenfolge")
          : l(
              "Outside the examples. Keep the finite verb second in a statement and last after weil.",
              "Außerhalb der Beispiele. Verb im Hauptsatz an zweiter Stelle, nach weil am Ende.",
            )}
      </p>
      <div className="actions">
        {patterns.slice(sub ? 3 : 0, sub ? 5 : 3).map((x, i) => (
          <button
            className="token"
            key={x}
            onClick={() =>
              set(
                (sub
                  ? [
                      "ich|bleibe|zu Hause|weil|ich|krank|bin",
                      "weil|ich|krank|bin|bleibe|ich|zu Hause",
                    ]
                  : [
                      "ich|gehe|heute|zur Arbeit",
                      "heute|gehe|ich|zur Arbeit",
                      "zur Arbeit|gehe|ich|heute",
                    ])[i].split("|"),
              )
            }
          >
            {x}
          </button>
        ))}
      </div>
      <div className="actions">
        {[
          "Vorfeld",
          "Linke Satzklammer",
          "Mittelfeld",
          "Rechte Satzklammer",
          "Nachfeld",
        ].map((x, i) => (
          <div className="well" key={x}>
            <small>{x}</small>
            <h3>
              {(validOrder(s)
                ? sub
                  ? words[0] === "weil"
                    ? ["Weil ich krank bin", "bleibe", "ich zu Hause", "—", "—"]
                    : ["Ich", "bleibe", "zu Hause", "—", "weil ich krank bin"]
                  : [words[0], words[1], words.slice(2).join(" "), "—", "—"]
                : [])[i] ?? "—"}
            </h3>
          </div>
        ))}
      </div>
    </div>
  );
}
const transformations = [
  [
    "Aktiv → Passiv",
    "Das Team prüft den Code.",
    "Der Code wird vom Team geprüft.",
    "Das Objekt wird Subjekt. Werden + Partizip II nennt den Vorgang.",
  ],
  [
    "Präsens → Perfekt",
    "Ich lerne Deutsch.",
    "Ich habe Deutsch gelernt.",
    "Das Hilfsverb trägt die Personalendung. Das Partizip schließt den Satz.",
  ],
  [
    "Hauptsatz → Nebensatz",
    "Ich bin krank.",
    "Ich bleibe zu Hause, weil ich krank bin.",
    "Weil schiebt das finite Verb ans Ende.",
  ],
  [
    "Direkt → Indirekt",
    "Er sagt: „Ich bin müde.“",
    "Er sagt, er sei müde.",
    "Sei markiert die Aussage als Bericht.",
  ],
  [
    "Indikativ → Konjunktiv II",
    "Ich habe Zeit.",
    "Ich hätte Zeit.",
    "Hätte beschreibt eine Möglichkeit.",
  ],
  [
    "Relativsatz",
    "Ich sehe einen Mann. Er wartet.",
    "Ich sehe einen Mann, der wartet.",
    "Der bezieht sich auf Mann und ist Subjekt von wartet.",
  ],
];
export function Transform({ topic = "" }: { topic?: string }) {
  const [n, set] = useState(
      ({ k1: 3, k2: 4, relative: 5 } as Record<string, number>)[topic] ?? 0,
    ),
    [show, toggle] = useState(false),
    [, a, b, why] = transformations[n];
  return (
    <div className="stack">
      <Pick
        label="Umformung"
        options={transformations.map((x) => x[0])}
        n={n}
        set={(i) => {
          set(i);
          toggle(false);
        }}
      />
      <h3>{a}</h3>
      <Button onClick={() => toggle(!show)}>Umformen ↔</Button>
      {show && (
        <>
          <h3>
            {b
              .split(" ")
              .map((x, i) =>
                a.split(" ")[i] === x ? x + " " : <mark key={i}>{x} </mark>,
              )}
          </h3>
          <p>{why}</p>
        </>
      )}
    </div>
  );
}
export const visuals = {
  Kasus: Cases,
  Position,
  Deklination: Declension,
  Satzbau: Order,
  Zeiten: Timeline,
  Umformung: Transform,
};
