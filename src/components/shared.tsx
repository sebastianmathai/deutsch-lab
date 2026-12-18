import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import { useLang, flash } from "../state";
import { save } from "../database";
import { BookmarkPlus } from "lucide-react";
export { Button };
export function Go({
  to,
  children,
  outline = false,
}: {
  to: string;
  children: React.ReactNode;
  outline?: boolean;
}) {
  return (
    <Button asChild variant={outline ? "outline" : "default"}>
      <Link to={to}>{children}</Link>
    </Button>
  );
}
export function Save({
  text,
  kind = "Beispiel",
}: {
  text: string;
  kind?: string;
}) {
  const l = useLang();
  return (
    <button
      aria-label={l("Save to notebook", "Im Notizbuch speichern")}
      className="icon"
      onClick={async () => {
        await save(kind, text);
        flash(l("Saved in notebook", "Im Notizbuch gespeichert"));
      }}
    >
      <BookmarkPlus />
    </button>
  );
}
export function Select({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: readonly string[];
  value: string;
  set: (s: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function NumberField({
  label,
  value,
  set,
  min = 1,
  max = 10000,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        value={Number.isNaN(value) ? "" : value}
        min={min}
        max={max}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
