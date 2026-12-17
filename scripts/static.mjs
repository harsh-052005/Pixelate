import { readFileSync, writeFileSync } from "node:fs";
// Hatchable adds a different version query to every static script.
// Turbopack expects one shared suffix. Load its already hashed URLs intact.
const path = "out/index.html";
const html = readFileSync(path, "utf8").replace(
  /<script src="(\/_next\/static\/chunks\/[^"]+\.js)" async=""><\/script>/g,
  (_, url) =>
    `<script>{const chunk=document.createElement("script");chunk.src=${JSON.stringify(url)};chunk.async=true;document.head.appendChild(chunk)}</script>`,
);
writeFileSync(path, html);
