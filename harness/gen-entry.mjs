import { readdirSync, statSync, writeFileSync } from "fs";
import { join, relative } from "path";
const pages = [];
function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === "page.tsx") pages.push(p); } }
walk("../src/app");
let imports = "", routes = [];
pages.forEach((p, i) => {
  const rel = relative("../src/app", p).replace(/\\/g, "/").replace(/\/?page\.tsx$/, "");
  const route = "/" + rel.split("/").filter((s) => !/^\(.*\)$/.test(s)).join("/");
  const inApp = rel.startsWith("(app)");
  imports += `import P${i} from "@/app/${rel ? rel + "/" : ""}page";\n`;
  routes.push(`{ pattern: ${JSON.stringify(route === "/" ? "/" : route.replace(/\/$/, ""))}, C: P${i}, app: ${inApp} }`);
});
const src = `${imports}
import { createRoot } from "react-dom/client";
import { Providers } from "@/app/providers";
import AppLayout from "@/app/(app)/layout";
import NotFound from "@/app/not-found";
import { usePath, paramsStore } from "./shims/router";
const routes = [${routes.join(",\n")}];
function match(path: string) {
  const segs = path.split("?")[0].split("/").filter(Boolean);
  let best: any = null;
  for (const r of routes) {
    const ps = r.pattern.split("/").filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params: Record<string,string> = {}; let ok = true, score = 0;
    ps.forEach((p, i) => { if (p.startsWith("[")) params[p.slice(1, -1)] = decodeURIComponent(segs[i]); else if (p !== segs[i]) ok = false; else score++; });
    if (ok && (!best || score > best.score)) best = { r, params, score };
  }
  return best;
}
function App() {
  const path = usePath();
  const m = match(path);
  if (!m) return <NotFound />;
  paramsStore.current = m.params;
  const C = m.r.C;
  return m.r.app ? <AppLayout><C /></AppLayout> : <C />;
}
window.addEventListener("error", (e) => { (window as any).__errors = [...((window as any).__errors || []), String(e.message)]; });
createRoot(document.getElementById("root")!).render(<Providers><App /></Providers>);
`;
writeFileSync("entry.tsx", src);
console.log(routes.length, "routes");
