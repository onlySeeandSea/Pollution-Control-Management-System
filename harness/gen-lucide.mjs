import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
const names = new Set();
function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|ts)$/.test(f)) { const s = readFileSync(p, "utf8"); for (const m of s.matchAll(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/g)) for (const n of m[1].split(",")) { const t = n.trim().replace(/^type\s+/, ""); if (t && t !== "LucideIcon") names.add(t); } } } }
walk("../src");
let out = `import { createElement } from "react";\nexport type LucideIcon = (p: any) => any;\nconst mk = (n: string) => (p: any) => createElement("svg", { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "data-icon": n, className: p.className, "aria-hidden": true }, createElement("circle", { cx: 12, cy: 12, r: 8 }));\n`;
for (const n of [...names].sort()) out += `export const ${n} = mk("${n}");\n`;
writeFileSync("shims/lucide-react.ts", out);
console.log([...names].sort().join(" "));
