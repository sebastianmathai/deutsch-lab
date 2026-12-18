import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
writeFileSync(
  "dist/index.html",
  html.replace(
    "</head>",
    '<link rel="manifest" href="./manifest.webmanifest"></head>',
  ),
);
const assets = readdirSync("dist/assets").map((file) => "assets/" + file);
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#4433b3"/><path d="M22 10h20M26 10v17L12 49q-2 5 4 5h32q6 0 4-5L38 27V10M20 38h24" stroke="white" fill="none" stroke-width="5" stroke-linecap="round"/></svg>';
writeFileSync("dist/icon.svg", icon);
writeFileSync(
  "dist/manifest.webmanifest",
  JSON.stringify({
    name: "DeutschLab",
    short_name: "DeutschLab",
    display: "standalone",
    start_url: "./",
    scope: "./",
    background_color: "#fafbfe",
    theme_color: "#4433b3",
    icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
  }),
);
const files = ["index.html", "icon.svg", "manifest.webmanifest", ...assets];
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("dist/" + f));
const cache = "deutschlab-static-" + hash.digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `
const name='${cache}',files=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('deutschlab-static-')&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
 const file=event.request.url.slice(self.registration.scope.length).split(/[?#]/)[0]||'index.html'
 if(files.includes(file))event.respondWith(caches.open(name).then(async c=>await c.match(file)||fetch(event.request)))
})
`,
);
