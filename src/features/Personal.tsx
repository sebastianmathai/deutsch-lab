import Offline from "../components/Offline";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  db,
  save,
  backup,
  download,
  restore,
  reset,
  changeThresholds,
} from "../database";
import { useLang, usePrefs, change, flash } from "../state";
import { byId } from "../content";
import { Button, Select, NumberField } from "../components/shared";
export default function Personal({ settings = false }: { settings?: boolean }) {
  return settings ? <Settings /> : <Notebook />;
}
function Settings() {
  const p = usePrefs(),
    l = useLang(),
    [name, N] = useState(p.name),
    [intervals, I] = useState(p.intervals.join(",")),
    [min, M] = useState(p.min),
    [reviews, R] = useState(p.reviews),
    [goal, G] = useState(p.goal);
  async function apply() {
    const values = changeThresholds.safeParse({
      ...p,
      name,
      goal,
      min,
      reviews,
      intervals: intervals.split(",").map(Number),
    });
    if (!values.success) {
      flash(
        l(
          "Check the numbers and increasing intervals starting at zero.",
          "Zahlen und aufsteigende Intervalle ab null prüfen.",
        ),
      );
      return;
    }
    await change(values.data);
    flash(l("Saved", "Gespeichert"));
  }
  async function csv() {
    const a = await db.attempts.toArray();
    const quote = (v: unknown) =>
      '"' +
      String(v ?? "")
        .replace(/^(?=\s*[=+@-])/, "'")
        .replaceAll('"', '""') +
      '"';
    download(
      "DeutschLab.csv",
      "\ufeff" +
        [
          Object.keys(a[0] ?? {}),
          ...a.map((x) => Object.keys(a[0]).map((k) => x[k as keyof typeof x])),
        ]
          .map((row) => row.map(quote).join(","))
          .join("\r\n"),
    );
  }
  return (
    <div className="stack">
      <h1>{l("Settings", "Einstellungen")}</h1>
      <section className="stack">
        <div className="fields">
          <label>
            Name
            <input
              value={name}
              maxLength={40}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <NumberField
            label="Minuten / Tag"
            value={goal}
            set={G}
            min={5}
            max={240}
          />
          <Select
            label="Sprache"
            options={["Deutsch + English", "Deutsch"]}
            value={p.de ? "Deutsch" : "Deutsch + English"}
            set={(v) => change({ de: v === "Deutsch" })}
          />
          <Select
            label="Design"
            options={["Hell", "Dunkel"]}
            value={p.dark ? "Dunkel" : "Hell"}
            set={(v) => change({ dark: v === "Dunkel" })}
          />
        </div>
        <h2>{l("Mastery requirements", "Lernziele")}</h2>
        <div className="fields">
          <NumberField
            label={l("Distinct questions", "Verschiedene Fragen")}
            value={min}
            set={M}
            min={3}
          />
          <NumberField
            label={l(
              "Successful delayed reviews",
              "Spätere richtige Antworten",
            )}
            value={reviews}
            set={R}
          />
          <label>
            {l("Intervals in days", "Intervalle in Tagen")}
            <input value={intervals} onChange={(e) => I(e.target.value)} />
          </label>
        </div>
        <Button onClick={apply}>{l("Save settings", "Speichern")}</Button>
      </section>
      <section className="stack">
        <h2>{l("Local data", "Lokale Daten")}</h2>
        <p>
          {l(
            "Progress and notes live only in this browser on this device. Download a backup before clearing site data. A reset or restore exports a copy first.",
            "Fortschritt und Notizen bleiben in diesem Browser auf diesem Gerät. Vor dem Löschen der Browserdaten bitte sichern. Vor Zurücksetzen oder Import wird eine Kopie exportiert.",
          )}
        </p>
        <div className="actions">
          <Offline />
          <Button onClick={() => backup()}>
            {l("Export backup", "Sicherung exportieren")}
          </Button>
          <Button variant="outline" onClick={csv}>
            CSV · Übungen
          </Button>
        </div>
        <label>
          {l("Restore backup", "Sicherung laden")}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (
                !file ||
                !confirm(
                  l(
                    "Replace all local data with this backup?",
                    "Alle lokalen Daten ersetzen?",
                  ),
                )
              )
                return;
              try {
                const json = JSON.parse(await file.text());
                await backup();
                await restore(json);
                location.reload();
              } catch {
                flash(
                  l(
                    "Invalid backup. No changes made.",
                    "Ungültige Sicherung. Nichts geändert.",
                  ),
                );
              }
            }}
          />
        </label>
        <Button
          variant="outline"
          onClick={async () => {
            if (
              confirm(
                l(
                  "Reset ALL progress, settings and notes?",
                  "Alle Daten und Notizen zurücksetzen?",
                ),
              )
            ) {
              await backup();
              await reset();
              location.reload();
            }
          }}
        >
          {l("Reset progress", "Daten zurücksetzen")}
        </Button>
      </section>
    </div>
  );
}
function Notebook() {
  const [query, Q] = useState(""),
    [text, T] = useState(""),
    [tags, G] = useState(""),
    [kind, K] = useState("Notiz"),
    [back, B] = useState(""),
    l = useLang();
  const data = useLiveQuery(async () => ({
    notes: await db.notes.toArray(),
    flashcards: await db.flashcards.toArray(),
    bookmarks: await db.bookmarks.toArray(),
  }));
  if (!data) return null;
  const cards = [...data.notes, ...data.flashcards].filter((n) =>
    [n.text, n.back, n.tags, n.kind]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <div className="stack">
      <div className="between">
        <h1>{l("My Notebook", "Notizbuch")}</h1>
        <Button
          variant="outline"
          onClick={() =>
            download("DeutschLab-notes.json", JSON.stringify(data))
          }
        >
          Export
        </Button>
      </div>
      <section className="stack">
        <div className="fields">
          <Select
            label="Typ"
            value={kind}
            set={K}
            options={[
              "Notiz",
              "Wortschatz",
              "Regel",
              "Beispiel",
              "Fehler",
              "Karteikarte",
            ]}
          />
          <label>
            Tags
            <input value={tags} onChange={(e) => G(e.target.value)} />
          </label>
        </div>
        <label>
          Text
          <textarea value={text} onChange={(e) => T(e.target.value)} />
        </label>
        {kind === "Karteikarte" && (
          <label>
            Antwort
            <input value={back} onChange={(e) => B(e.target.value)} />
          </label>
        )}
        <Button
          disabled={!text.trim() || (kind === "Karteikarte" && !back.trim())}
          onClick={async () => {
            await save(kind, text, tags, kind === "Karteikarte" ? back : "");
            T("");
            B("");
            G("");
          }}
        >
          {l("Save note", "Speichern")}
        </Button>
      </section>
      <section className="stack">
        <div className="actions">
          {data.bookmarks.map((x) => (
            <Link key={x.id} to={"/lesson/" + x.id}>
              ★ {byId[x.id].title}
            </Link>
          ))}
        </div>
        <input
          value={query}
          aria-label="Suche"
          placeholder={l("Search notes and tags", "Notizen und Tags suchen")}
          onChange={(e) => Q(e.target.value)}
        />
        {cards.map((n) => (
          <div className="well" key={n.id}>
            <small>
              {n.kind} · {n.tags}
            </small>
            <h3 style={{ whiteSpace: "pre-wrap" }}>{n.text}</h3>
            {n.back && (
              <details>
                <summary>Antwort</summary>
                <p>{n.back}</p>
              </details>
            )}
          </div>
        ))}
        {!cards.length && (
          <p>
            {l(
              "Save a rule or example from any lesson.",
              "Speichere eine Regel oder ein Beispiel in einer Lektion.",
            )}
          </p>
        )}
      </section>
    </div>
  );
}
