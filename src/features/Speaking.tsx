import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useVoice } from "../hooks/speech";
import { byId } from "../content";
import { usePrefs, useLang } from "../state";
import { Select, Save, Go, Button } from "../components/shared";
import { Blocks } from "../components/Visual";
const situations = [
  [
    "Vorstellungsgespräch",
    "k2",
    "Frage nach dem Team.",
    "Könnten Sie mir das Team vorstellen?",
    "Könntest du mir das Team vorstellen?",
    "Could you introduce me to the team?",
  ],
  [
    "Kollegium",
    "sub",
    "Begründe eine Verspätung.",
    "Ich komme später, weil mein Zug ausfällt.",
    "Ich bin später da, weil mein Zug ausfällt.",
    "I will be late because my train is cancelled.",
  ],
  [
    "Softwaremeeting",
    "passiv",
    "Erkläre die Freigabe.",
    "Ihr Update wird morgen getestet.",
    "Dein Update wird morgen getestet.",
    "Your update will be tested tomorrow.",
  ],
  [
    "Technischer Fehler",
    "relative",
    "Beschreibe den Fehler.",
    "Sehen Sie den Fehler, der den Start verhindert?",
    "Siehst du den Fehler, der den Start verhindert?",
    "Do you see the error that prevents startup?",
  ],
  [
    "Termin",
    "k2",
    "Bitte um einen neuen Termin.",
    "Hätten Sie am Montag Zeit?",
    "Hättest du am Montag Zeit?",
    "Would you be free on Monday?",
  ],
  [
    "Arztbesuch",
    "fixed",
    "Berichte über die Dauer.",
    "Ich habe seit einer Woche Schmerzen.",
    "Mir tut seit einer Woche alles weh.",
    "I have been in pain for a week.",
  ],
  [
    "Supermarkt",
    "wechsel",
    "Frage nach der Milch.",
    "Wissen Sie, ob die Milch im Kühlregal steht?",
    "Weißt du, ob die Milch im Kühlregal steht?",
    "Do you know if the milk is in the refrigerated section?",
  ],
  [
    "Telefon",
    "imp",
    "Bitte um Rückruf.",
    "Rufen Sie mich bitte zurück.",
    "Ruf mich bitte zurück.",
    "Please call me back.",
  ],
  [
    "Behörde",
    "dat",
    "Frage nach dem Formular.",
    "Helfen Sie mir bitte mit dem Formular?",
    "Hilfst du mir bitte mit dem Formular?",
    "Will you help me with the form?",
  ],
  [
    "Bahnreise",
    "order",
    "Frage nach der Abfahrt.",
    "Wann fährt Ihr Zug ab?",
    "Wann fährt dein Zug ab?",
    "When does your train leave?",
  ],
  [
    "Alltag",
    "akk",
    "Bitte um einen Stift.",
    "Haben Sie einen Stift?",
    "Hast du einen Stift?",
    "Do you have a pen?",
  ],
];
export default function Speaking() {
  const [params] = useSearchParams(),
    [i, set] = useState(
      Math.max(
        0,
        situations.findIndex((x) => x[1] === params.get("topic")),
      ),
    );
  return (
    <div className="stack">
      <h1>{useLang()("Speaking Practice", "Sprechen")}</h1>
      <Select
        label="Situation"
        options={situations.map((x) => x[0])}
        value={situations[i][0]}
        set={(v) => set(situations.findIndex((x) => x[0] === v))}
      />
      <Scene key={i} data={situations[i]} />
    </div>
  );
}
function Scene({ data }: { data: string[] }) {
  const [, id, prompt, a, b, en] = data,
    [formal, F] = useState(true),
    [open, O] = useState(false),
    [translation, T] = useState(false),
    text = formal ? a : b,
    speak = useVoice(),
    l = useLang(),
    p = usePrefs(),
    [words, W] = useState(a.split(" ").reverse());
  return (
    <section className="stack">
      <h2>{prompt}</h2>
      <p>
        {l(
          "Role-play your reply aloud. Then reveal the model, listen and repeat.",
          "Antworte laut. Öffne dann die Lösung und sprich nach.",
        )}
      </p>
      <div className="actions">
        <Button onClick={() => O(!open)}>Musterantwort</Button>
        <Button
          variant="outline"
          onClick={() => {
            F(!formal);
            W((formal ? b : a).split(" ").reverse());
          }}
        >
          {formal ? "Sie → du" : "du → Sie"}
        </Button>
      </div>
      {open && (
        <div className="well">
          <h2>
            {text}
            <Save text={text} />
          </h2>
          {!p.de && (
            <Button variant="ghost" onClick={() => T(!translation)}>
              Translation
            </Button>
          )}
          {translation && !p.de && <p>{en}</p>}
        </div>
      )}
      {speak ? (
        <Button onClick={() => speak(text)}>Anhören</Button>
      ) : (
        <p>
          {l(
            "No local German voice available. Read the model aloud.",
            "Keine lokale deutsche Stimme. Lies die Lösung laut vor.",
          )}
        </p>
      )}
      <h3>Satz bilden</h3>
      <Blocks words={words} set={W} />
      <p>
        {words.join(" ") === text
          ? "✓ " + text
          : l(
              "Move the words to match the model.",
              "Ordne die Wörter wie im Beispiel.",
            )}
      </p>
      <Go to={"/lesson/" + id}>{byId[id].title} →</Go>
    </section>
  );
}
