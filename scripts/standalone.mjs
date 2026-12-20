import { writeFile } from "node:fs/promises";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// A classic script and embedded assets avoid file:// module and font restrictions.
// Keep this independent of the split Pages build and its service worker.
const result = await build({
  configFile: false,
  publicDir: false,
  plugins: [react(), tailwind()],
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    write: false,
    lib: { entry: "src/main.tsx", name: "DeutschLab", formats: ["iife"] },
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const output = [result].flat().flatMap((bundle) => bundle.output);
const scripts = output.filter((file) => file.type === "chunk");
const styles = output.filter((file) => file.fileName.endsWith(".css"));
if (scripts.length !== 1 || !styles.length || output.length !== 1 + styles.length)
  throw new Error("Expected one embedded app script and only inline styles");
const css = styles.map((file) => file.source).join("\n");
const js = scripts[0].code.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DeutschLab · German grammar</title>
<style>${css}</style>
</head>
<body>
<div id="root">Opening DeutschLab… <noscript>Enable JavaScript to study.</noscript></div>
<script>${js}</script>
</body>
</html>`;
await writeFile("DeutschLab.html", html);
console.log("Open DeutschLab.html in your browser.");
