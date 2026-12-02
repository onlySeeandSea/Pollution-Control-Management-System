"use client";

import { useMemo, useState } from "react";

/** Search + sort + pagination state for client-side tables. */
export function useTable<T, K extends string>(
  items: T[],
  opts: { search: (t: T) => (string | number | null | undefined)[]; sorters: Record<K, (t: T) => string | number>; initialSort: { key: NoInfer<K>; dir: "asc" | "desc" }; pageSize?: number },
) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(opts.initialSort);
  const [page, setPage] = useState(1);
  const pageSize = opts.pageSize ?? 10;
  const { search, sorters } = opts;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? items.filter((t) => search(t).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q))) : items;
    const key = sorters[sort.key];
    return [...list].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      const c = typeof ka === "number" && typeof kb === "number" ? ka - kb : String(ka).localeCompare(String(kb));
      return sort.dir === "asc" ? c : -c;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  return {
    query,
    setQuery: (q: string) => {
      setQuery(q);
      setPage(1);
    },
    sort,
    onSort: (key: K) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" })),
    filtered,
    rows: filtered.slice((current - 1) * pageSize, current * pageSize),
    page: current,
    pageCount,
    setPage,
    pageSize,
  };
}

/** Read ?key= from the URL once on mount (avoids useSearchParams Suspense requirements). */
export function readQueryParam(key: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}
