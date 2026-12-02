import P0 from "@/app/(app)/aop/[id]/page";
import P1 from "@/app/(app)/aop/page";
import P2 from "@/app/(app)/compliance/page";
import P3 from "@/app/(app)/compliance/permits/[id]/page";
import P4 from "@/app/(app)/documents/page";
import P5 from "@/app/(app)/page";
import P6 from "@/app/(app)/pco/[id]/page";
import P7 from "@/app/(app)/pco/page";
import P8 from "@/app/(app)/reports/page";
import P9 from "@/app/(app)/settings/page";
import P10 from "@/app/(app)/wacs/[id]/edit/page";
import P11 from "@/app/(app)/wacs/[id]/page";
import P12 from "@/app/(app)/wacs/monthly/page";
import P13 from "@/app/(app)/wacs/new/page";
import P14 from "@/app/(app)/wacs/page";
import P15 from "@/app/login/page";

import { createRoot } from "react-dom/client";
import { Providers } from "@/app/providers";
import AppLayout from "@/app/(app)/layout";
import NotFound from "@/app/not-found";
import { usePath, paramsStore } from "./shims/router";
const routes = [{ pattern: "/aop/[id]", C: P0, app: true },
{ pattern: "/aop", C: P1, app: true },
{ pattern: "/compliance", C: P2, app: true },
{ pattern: "/compliance/permits/[id]", C: P3, app: true },
{ pattern: "/documents", C: P4, app: true },
{ pattern: "/", C: P5, app: true },
{ pattern: "/pco/[id]", C: P6, app: true },
{ pattern: "/pco", C: P7, app: true },
{ pattern: "/reports", C: P8, app: true },
{ pattern: "/settings", C: P9, app: true },
{ pattern: "/wacs/[id]/edit", C: P10, app: true },
{ pattern: "/wacs/[id]", C: P11, app: true },
{ pattern: "/wacs/monthly", C: P12, app: true },
{ pattern: "/wacs/new", C: P13, app: true },
{ pattern: "/wacs", C: P14, app: true },
{ pattern: "/login", C: P15, app: false }];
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
