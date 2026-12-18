export const cases = ["Nominativ", "Akkusativ", "Dativ", "Genitiv"],
  genders = ["Maskulin", "Feminin", "Neutral", "Plural"];
export const nouns = [
  ["Mann", "Männer", "Mannes"],
  ["Vater", "Väter", "Vaters"],
  ["Apfel", "Äpfel", "Apfels"],
  ["Hund", "Hunde", "Hundes"],
  ["Freund", "Freunde", "Freundes"],
  ["Frau", "Frauen", "Frau"],
  ["Mutter", "Mütter", "Mutter"],
  ["Tasche", "Taschen", "Tasche"],
  ["Lehrerin", "Lehrerinnen", "Lehrerin"],
  ["Schule", "Schulen", "Schule"],
  ["Kind", "Kinder", "Kindes"],
  ["Auto", "Autos", "Autos"],
  ["Buch", "Bücher", "Buches"],
  ["Mädchen", "Mädchen", "Mädchens"],
  ["Paket", "Pakete", "Pakets"],
];
export const types = ["bestimmt", "unbestimmt", "mein", "ohne Artikel"];
export const rows = (s: string) => s.split("|").map((x) => x.split(" "));
export const definite = rows(
  "der die das die|den die das die|dem der dem den|des der des der",
);
export const strong = rows("er e es e|en e es e|em er em en|en er en er");
export const weak = rows("e e e en|en e e en|en en en en|en en en en");
export const mixed = rows("er e es en|en e es en|en en en en|en en en en");
export const pronouns = rows(
  "er sie es sie|ihn sie es sie|ihm ihr ihm ihnen|seiner ihrer seiner ihrer",
);
export function article(c: number, g: number, type: number) {
  if (type === 0) return definite[c][g];
  if (type === 3) return "";
  if (type === 1 && g === 3) return null;
  return (
    (type === 1 ? "ein" : "mein") +
    [
      ["", "e", "", "e"],
      ["en", "e", "", "e"],
      ["em", "er", "em", "en"],
      ["es", "er", "es", "er"],
    ][c][g]
  );
}
export function phrase(
  c: number,
  index: number,
  type = 0,
  adj = "",
  plural = false,
) {
  const g = plural ? 3 : Math.floor(index / 5),
    a = article(c, g, type);
  if (a === null) return null;
  const [one, many, gen] = nouns[index],
    noun = plural
      ? many + (c === 2 && !/[ns]$/.test(many) ? "n" : "")
      : c === 3
        ? gen
        : one;
  const ending = adj ? [weak, mixed, mixed, strong][type][c][g] : "";
  return {
    a,
    adj,
    ending,
    noun,
    text: [a, adj + ending, noun].filter(Boolean).join(" "),
  };
}
export const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
export const persons = ["ich", "du", "er", "wir", "ihr", "sie"];
export const tenses = [
  "Präsens",
  "Präteritum",
  "Perfekt",
  "Plusquamperfekt",
  "Futur I",
  "Futur II",
];
const verbs: Record<string, string[]> = {
  lernen: [
    "lerne lernst lernt lernen lernt lernen",
    "lernte lerntest lernte lernten lerntet lernten",
    "gelernt",
  ],
  gehen: [
    "gehe gehst geht gehen geht gehen",
    "ging gingst ging gingen gingt gingen",
    "gegangen",
    "sein",
  ],
  aufstehen: [
    "stehe stehst steht stehen steht stehen",
    "stand standest stand standen standet standen",
    "aufgestanden",
    "sein",
    "auf",
  ],
  lesen: [
    "lese liest liest lesen lest lesen",
    "las lasest las lasen last lasen",
    "gelesen",
  ],
  sein: [
    "bin bist ist sind seid sind",
    "war warst war waren wart waren",
    "gewesen",
    "sein",
  ],
  haben: [
    "habe hast hat haben habt haben",
    "hatte hattest hatte hatten hattet hatten",
    "gehabt",
  ],
  werden: [
    "werde wirst wird werden werdet werden",
    "wurde wurdest wurde wurden wurdet wurden",
    "geworden",
    "sein",
  ],
  arbeiten: [
    "arbeite arbeitest arbeitet arbeiten arbeitet arbeitet",
    "arbeitete arbeitetest arbeitete arbeiteten arbeitetet arbeiteten",
    "gearbeitet",
  ],
};
export const infinitives = Object.keys(verbs);
export function conjugate(
  v: string,
  p: number,
  t: number,
  sub = false,
): string {
  if (!Object.hasOwn(verbs, v) || !persons[p] || !tenses[t] || (sub && t !== 0))
    return "—";
  const [, , part, aux = "haben", prefix] = verbs[v],
    form = (x: string, i: number) => verbs[x][i].split(" ")[p];
  if (sub)
    return v === "sein"
      ? "wäre wärst wäre wären wärt wären".split(" ")[p]
      : v === "haben"
        ? "hätte hättest hätte hätten hättet hätten".split(" ")[p]
        : "würde würdest würde würden würdet würden".split(" ")[p] + " " + v;
  if (t < 2) return form(v, t) + (prefix ? " " + prefix : "");
  if (t < 4) return form(aux, t - 2) + " " + part;
  return form("werden", 0) + " " + (t === 4 ? v : part + " " + aux);
}
export const spatial = [
  "auf",
  "unter",
  "über",
  "neben",
  "zwischen",
  "hinter",
  "vor",
  "in",
  "an",
];
export function space(prep: string, dest: boolean) {
  const noun =
    prep === "zwischen"
      ? dest
        ? "die Kisten"
        : "den Kisten"
      : dest
        ? "die Kiste"
        : "der Kiste";
  return (
    (dest ? "Ich lege den Ball " : "Der Ball liegt ") + prep + " " + noun + "."
  );
}
export const patterns = [
  "Ich gehe heute zur Arbeit.",
  "Heute gehe ich zur Arbeit.",
  "Zur Arbeit gehe ich heute.",
  "Ich bleibe zu Hause, weil ich krank bin.",
  "Weil ich krank bin, bleibe ich zu Hause.",
];
export const validOrder = (s: string) => patterns.includes(s);
