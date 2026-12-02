import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, dirname } from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const tw = require("/opt/npm-tools/node_modules/tailwindcss/dist/lib.js");
const twDir = "/opt/npm-tools/node_modules/tailwindcss";
const cands = new Set();
function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|ts)$/.test(f)) for (const m of readFileSync(p, "utf8").matchAll(/[^\s"'`{}<>()=;,]+/g)) cands.add(m[0]); } }
walk("../src");
const css = readFileSync("../src/app/globals.css", "utf8");
const compiler = await tw.compile(css, { base: "../src/app", loadStylesheet: async (id, base) => { const file = id === "tailwindcss" ? join(twDir, "index.css") : join(twDir, id.replace(/^tailwindcss\//, "")); return { content: readFileSync(file, "utf8"), base: dirname(file), path: file }; } });
writeFileSync("dist/app.css", compiler.build([...cands]));
console.log("css bytes", readFileSync("dist/app.css").length);
