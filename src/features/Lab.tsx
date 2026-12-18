import { useState } from "react";
import { Button, Select, NumberField } from "../components/shared";
import { Pick, visuals, Order, Timeline, Position } from "../components/Visual";
import {
  cases,
  genders,
  nouns,
  types,
  phrase,
  upper,
  spatial,
} from "../engines/grammar";
import { target, day, first } from "../engines/metrics";
import { useStats, useLang } from "../state";
export function Calculator({ adj = false }: { adj?: boolean }) {
  const [c, C] = useState(2),
    [g, G] = useState(0),
    [a, A] = useState(0),
    [n, N] = useState(0),
    [plural, P] = useState(0),
    [word, W] = useState("gut");
  const f = phrase(c, g * 5 + n, a, adj ? word : "", !!plural);
  const ex = f
    ? [
        upper(f.text) + " " + (plural ? "sind" : "ist") + " hier.",
        "Ich sehe " + f.text + ".",
        "Ich spreche von " + f.text + ".",
        "Das ist die Geschichte " + f.text + ".",
      ][c]
    : "";
  return (
    <div className="stack">
      <div className="fields">
        <Pick label="Genus" options={genders.slice(0, 3)} n={g} set={G} />
        <Pick label="Kasus" options={cases} n={c} set={C} />
        <Pick
          label="Numerus"
          options={["Singular", "Plural"]}
          n={plural}
          set={P}
        />
        <Pick label="Artikel" options={types} n={a} set={A} />
        <Pick
          label="Nomen"
          options={nouns.slice(g * 5, g * 5 + 5).map((x) => x[0])}
          n={n}
          set={N}
        />
        {adj && (
          <Select
            label="Adjektiv"
            options={["gut", "klein", "nett", "schön", "alt", "neu", "jung"]}
            value={word}
            set={W}
          />
        )}
      </div>
      {!f ? (
        <p>Kein unbestimmter Artikel im Plural.</p>
      ) : (
        <div className="well" aria-live="polite">
          <h2>
            {adj ? (
              <>
                {f.a} {f.adj}
                <mark>{f.ending}</mark> {f.noun}
              </>
            ) : (
              f.a || "Nullartikel"
            )}
          </h2>
          <p>
            {cases[c]} · {plural ? "Plural" : genders[g]} · {types[a]} ·{" "}
            {
              [
                "Wer oder was? Subjekt",
                "Wen oder was? Direktes Objekt",
                "Wem? Hier nach von",
                "Wessen? Zugehörigkeit",
              ][c]
            }
          </p>
          <h3 className="my-3">
            {a === 3 && !plural ? "Form: " + f.text : ex}
          </h3>
          {adj && (
            <p>
              {
                [
                  "Schwach · Der Artikel zeigt den Kasus, das Adjektiv erhält -e oder -en.",
                  "Gemischt · Fehlt die Endung am Artikel, übernimmt das Adjektiv das Signal.",
                  "Gemischt · Mein folgt dem Muster von ein, auch mit Pluralformen.",
                  "Stark · Ohne Artikel trägt das Adjektiv das Signal.",
                ][a]
              }
            </p>
          )}
        </div>
      )}
    </div>
  );
}
const fixed = [
  "mit · Begleitung · mit dem Bus fahren",
  "für · Zweck · sich für den Kurs interessieren",
  "aus · Herkunft · aus der Stadt kommen",
  "bei · Ort · bei der Post arbeiten",
  "nach · Ziel · nach der Arbeit (Zeit)",
  "von · Quelle · von einer Reise erzählen",
  "zu · Ziel · zum Arzt gehen",
  "seit · Dauer · seit einem Jahr warten",
  "durch · Weg · durch den Wald gehen",
  "gegen · Widerstand · gegen den Plan stimmen",
  "ohne · Fehlen · ohne einen Mantel gehen",
  "um · Bezug · um Hilfe bitten",
  "wegen · Grund · wegen des Wetters (umgangssprachlich auch Dativ)",
  "trotz · Gegensatz · trotz des Regens (auch Dativ möglich)",
];
function Checker() {
  const [n, set] = useState(0);
  return (
    <div className="stack">
      <Pick
        label="Präposition"
        options={[...fixed.map((s) => s.split(" ")[0]), "Wechselpräpositionen"]}
        n={n}
        set={set}
      />
      {n === fixed.length ? (
        <Position />
      ) : (
        <>
          <h2>{cases[n > 11 ? 3 : n === 1 || n >= 8 ? 1 : 2]}</h2>
          <p>{fixed[n]}</p>
        </>
      )}
    </div>
  );
}
function Finder() {
  const [n, set] = useState(0),
    [m, M] = useState(0);
  const options = [
    [
      "Subjekt",
      "direktes Objekt (sehen)",
      "Empfänger (geben)",
      "Besitz (Attribut)",
    ],
    ["helfen", "danken", "sehen", "besuchen", "gedenken"],
    ["warten auf", "träumen von", "denken an", "teilnehmen an"],
    ["Wo?", "Wohin?"],
    ["unklar"],
  ];
  return (
    <div className="stack">
      <Pick
        label="Was bestimmt den Kasus?"
        options={[
          "Satzfunktion",
          "Verb",
          "Feste Verbindung",
          "Raum · " + spatial.join(", "),
          "Andere Präposition",
          "Unbekannt",
        ]}
        n={n}
        set={(x) => {
          set(x);
          M(0);
        }}
      />
      {n === 4 ? (
        <Checker />
      ) : n === 5 ? (
        <p>Ohne bekannte Konstruktion nicht bestimmbar.</p>
      ) : (
        <>
          <Pick
            label="Welche Funktion oder Verbindung?"
            options={options[n]}
            n={m}
            set={M}
          />
          <h2>
            {options[n][m]} →{" "}
            {
              cases[
                [
                  [0, 1, 2, 3],
                  [2, 2, 1, 1, 3],
                  [1, 2, 1, 2],
                  [2, 1],
                ][n][m]
              ]
            }
          </h2>
          <p>
            {
              [
                "Die Funktion der Nominalgruppe bestimmt die Form.",
                "Das Verb verlangt diesen Fall für sein Objekt.",
                "Lerne das Verb zusammen mit Präposition und Kasus.",
                "Entscheidend ist der Wechsel der Lage, nicht Bewegung allein.",
              ][n]
            }
          </p>
        </>
      )}
    </div>
  );
}
const comparisons = [
  "als · einmal früher · Als ich ankam|wenn · wiederholt oder bedingt · Wenn es regnet|wann · Zeitfrage · Wann kommst du?",
  "obwohl · Verb am Ende · obwohl es regnet|trotzdem · Hauptsatz · Trotzdem gehe ich.",
  "weil · Nebensatz · weil ich müde bin|denn · Hauptsatz · denn ich bin müde",
  "seit · Dauer · seit einem Jahr|vor · Zeitpunkt · vor einem Jahr",
  "zu · Person · zu dir|nach · Stadt · nach Bonn|in · hinein · ins Kino",
  "nicht · Eigenschaft · nicht kalt|kein · Nomen · kein Schnee",
  "Dativ · Empfänger · dem Kind|Akkusativ · Gegenstand · den Ball",
  "Perfekt · häufig mündlich · hat gespielt|Präteritum · Erzählung · spielte",
  "wurde · Vergangenheit · Es wurde kalt.|würde · Möglichkeit · Ich würde gehen.",
  "dass · Konjunktion · dass er kommt|das · Artikel oder Pronomen · das Haus",
  "damit · eigener Satz · damit du schläfst|um … zu · gleiches Subjekt · um zu schlafen",
  "kennen · vertraut sein · Ich kenne Berlin.|wissen · Tatsache · Ich weiß, wo Berlin liegt.",
];
function Compare() {
  const [i, set] = useState(0);
  return (
    <div className="stack">
      <Pick
        label="Vergleich"
        options={comparisons.map((x) =>
          x
            .split("|")
            .map((y) => y.split(" ·")[0])
            .join(" / "),
        )}
        n={i}
        set={set}
      />
      <div className="fields">
        {comparisons[i].split("|").map((x) => (
          <div key={x} className="well flex-1">
            <h2>{x.split(" · ")[0]}</h2>
            <p>{x.split(" · ")[1]}</p>
            <b>{x.split(" · ")[2]}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
function Goal() {
  const s = useStats(),
    a = first(s.attempts),
    [goal, G] = useState(85),
    [total, T] = useState(100),
    [date, D] = useState(day());
  const r = target(
    a.length,
    a.filter((x) => x.ok).length,
    goal,
    1 + (Date.parse(date) - Date.parse(day())) / 86400000,
    total,
  );
  return (
    <div className="stack">
      <div className="fields">
        <NumberField label="Ziel (%)" value={goal} set={G} max={100} />
        <NumberField label="Aufgaben insgesamt" value={total} set={T} />
        <label>
          Bis
          <input
            type="date"
            value={date}
            min={day()}
            onChange={(e) => D(e.target.value)}
          />
        </label>
      </div>
      <p>
        {!r
          ? "Eingaben prüfen"
          : !isFinite(r.need)
            ? "100 % nach Fehlern nicht erreichbar"
            : a.length +
              " bisher · " +
              r.left +
              " offen · davon mindestens " +
              Math.max(0, r.correct) +
              " richtig · " +
              r.perDay +
              " pro Tag · ca. " +
              Math.ceil(r.left * 0.67) +
              " min (40 s/Aufgabe)"}
      </p>
    </div>
  );
}
export default function Lab({ visual = false }: { visual?: boolean }) {
  const [n, set] = useState(0),
    l = useLang(),
    tools = visual
      ? Object.keys(visuals)
      : [
          "Artikel",
          "Adjektivendung",
          "Konjugation",
          "Kasusfinder",
          "Satzbau",
          "Präpositionen",
          "Vergleich",
          "Übungsziel",
        ];
  const Tool = visual
    ? Object.values(visuals)[n]
    : [Calculator, Calculator, Timeline, Finder, Order, Checker, Compare, Goal][
        n
      ];
  return (
    <div className="stack">
      <h1>
        {visual
          ? l("Visual Grammar", "Grammatik sehen")
          : l("Grammar Lab", "Grammatiklabor")}
      </h1>
      <div className="actions">
        {tools.map((x, i) => (
          <Button
            key={x}
            variant={i === n ? "default" : "outline"}
            onClick={() => set(i)}
          >
            {x}
          </Button>
        ))}
      </div>
      <section className="stack">
        <h2>{tools[n]}</h2>
        {visual ? (
          <Tool key={n} />
        ) : n === 1 ? (
          <Calculator adj />
        ) : (
          <Tool key={n} />
        )}
      </section>
    </div>
  );
}
