import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const blocked =
  /private-sources|_skript_gr|(?:-----BEGIN [A-Z ]*PRIVATE KEY-----)|AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[\w]{45,}|sk-proj-[\w-]{25,}|%PDF-|deutschkurse-passau/i;
const tracked = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
}).split("\0");
if (
  tracked.some((f) =>
    /^(resources|private-sources|ocr|extracted|learning-data)\/|\.(pdf|pem|key|env)$/i.test(
      f,
    ),
  )
)
  throw Error("Private tracked file");
for (const f of readdirSync("dist", { recursive: true })) {
  const path = join("dist", f),
    stat = lstatSync(path);
  if (f === "assets" && stat.isDirectory()) continue;
  if (
    f.endsWith(".png") &&
    !readFileSync(path).equals(readFileSync("src/assets/berlin.png"))
  )
    throw Error("Unapproved image");
  if (
    !stat.isFile() ||
    !/^(?:index\.html|manifest\.webmanifest|sw\.js|icon\.svg)$|^assets[\\/][a-zA-Z0-9_-]+\.(js|css|woff2|png)$/.test(
      f,
    ) ||
    blocked.test(readFileSync(path, "latin1"))
  )
    throw Error("Unexpected artifact: " + f);
}
if (!readFileSync("dist/index.html", "utf8").includes("/deutsch-lab/assets/"))
  throw Error("Incorrect base");
console.log("Public artifact checks passed");
