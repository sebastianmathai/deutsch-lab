import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const python =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
execFileSync(
  existsSync(python) ? python : "python",
  ["-X", "utf8", "scripts/pdf-processing/extract.py", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
