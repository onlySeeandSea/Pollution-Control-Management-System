import { useSyncExternalStore } from "react";
const listeners = new Set<() => void>();
export function navigate(href: string, replace = false) {
  if (replace) history.replaceState(null, "", href); else history.pushState(null, "", href);
  window.scrollTo(0, 0);
  listeners.forEach((l) => l());
}
window.addEventListener("popstate", () => listeners.forEach((l) => l()));
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function usePath() { return useSyncExternalStore(subscribe, () => location.pathname + location.search); }
export const paramsStore: { current: Record<string, string> } = { current: {} };
