import { navigate, usePath, paramsStore } from "./router";
export function usePathname() { return usePath().split("?")[0]; }
export function useRouter() { return { push: (h: string) => navigate(h), replace: (h: string) => navigate(h, true), back: () => history.back(), refresh: () => {}, prefetch: () => {} }; }
export function useParams<T = Record<string, string>>() { usePath(); return paramsStore.current as T; }
export function useSearchParams() { const p = usePath(); return new URLSearchParams(p.split("?")[1] ?? ""); }
export function notFound(): never { throw new Error("notFound"); }
