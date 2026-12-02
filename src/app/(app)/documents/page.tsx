"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Eye, FileText, FolderOpen, Pencil, RefreshCw, Search, Trash2, Upload } from "lucide-react";
import { BarList, ChartCard } from "@/components/charts/charts";
import { PageHeader } from "@/components/layout/page-header";
import { DocumentDialog, LINK_LABELS, useDocumentActions, useLinkedLabel } from "@/components/shared/documents";
import { readQueryParam, useTable } from "@/components/shared/use-table";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Pagination, StatCard } from "@/components/ui/misc";
import { SortTH, Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { DOCUMENT_CATEGORIES } from "@/lib/reference/institution";
import { retentionFor } from "@/lib/reference/process-manual";
import type { DocumentRecord, LinkedType } from "@/lib/types";
import { addYears, formatBytes, formatDate, sum } from "@/lib/utils";

export default function DocumentsPage() {
  const { data } = useData();
  const { can } = useAuth();
  const actions = useDocumentActions();
  const linkedLabel = useLinkedLabel();
  const [category, setCategory] = useState("");
  const [link, setLink] = useState<"" | "unlinked" | LinkedType>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [dialog, setDialog] = useState<{ kind: "upload" | "edit" | "replace"; doc?: DocumentRecord } | null>(null);

  useEffect(() => {
    if (readQueryParam("upload") === "1") {
      window.history.replaceState(null, "", "/documents");
      if (can("upload")) setDialog({ kind: "upload" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = useMemo(
    () =>
      data.documents.filter(
        (d) =>
          (!category || d.category === category) &&
          (!link || (link === "unlinked" ? !d.linkedType : d.linkedType === link)) &&
          (!from || d.createdAt.slice(0, 10) >= from) &&
          (!to || d.createdAt.slice(0, 10) <= to),
      ),
    [data.documents, category, link, from, to],
  );
  const t = useTable(list, {
    search: (d) => [d.title, d.fileName, d.category, d.description, d.campus, d.uploadedBy, linkedLabel(d)],
    sorters: { uploaded: (d) => d.createdAt, updated: (d) => d.updatedAt, title: (d) => d.title.toLowerCase(), category: (d) => d.category, size: (d) => d.sizeBytes },
    initialSort: { key: "updated", dir: "desc" },
  });
  const byCat = new Map<string, number>();
  for (const d of data.documents) byCat.set(d.category, (byCat.get(d.category) ?? 0) + 1);

  return (
    <div>
      <PageHeader
        title="Document Management"
        description="Central repository for compliance reports, permits, certificates, WACS data and AOP evidence. Files can be linked to AOP activities, WACS studies and PCO records."
        breadcrumbs={[{ label: "Document Management" }]}
        actions={
          can("upload") ? (
            <Button onClick={() => setDialog({ kind: "upload" })}>
              <Upload /> Upload document
            </Button>
          ) : null
        }
      />
      <div className="mb-5 grid gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-2 gap-3 xl:col-span-2">
          <StatCard label="Documents" value={data.documents.length} icon={<FolderOpen />} />
          <StatCard label="Linked to records" value={data.documents.filter((d) => d.linkedType).length} icon={<FileText />} tone="success" />
          <StatCard label="Total size" value={formatBytes(sum(data.documents.map((d) => d.sizeBytes)))} icon={<FolderOpen />} tone="neutral" />
          <StatCard label="Categories used" value={byCat.size} hint={`of ${DOCUMENT_CATEGORIES.length} defined`} icon={<FolderOpen />} tone="gold" />
        </div>
        <ChartCard title="By category" table={{ columns: ["Category", "Documents"], rows: Array.from(byCat.entries()) }}>
          {byCat.size ? (
            <BarList items={Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }))} />
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">No documents yet.</p>
          )}
        </ChartCard>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
              <Input placeholder="Search title, file, uploader…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search documents" />
            </div>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full sm:w-64" aria-label="Filter by category">
              <option value="">All categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </Select>
            <Select value={link} onChange={(e) => setLink(e.target.value as typeof link)} className="w-full sm:w-48" aria-label="Filter by link">
              <option value="">Any link</option>
              <option value="unlinked">Not linked</option>
              {Object.entries(LINK_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full sm:w-40" aria-label="Uploaded from" title="Uploaded from" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full sm:w-40" aria-label="Uploaded to" title="Uploaded to" />
          </div>
        </CardHeader>
        {t.filtered.length === 0 ? (
          <EmptyState title="No documents found" description={data.documents.length ? "Try different filters." : "Upload the first document."} />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <SortTH label="Title" sortKey="title" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Category" sortKey="category" sort={t.sort} onSort={t.onSort} />
                  <TH>Linked to</TH>
                  <SortTH label="Size" sortKey="size" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Uploaded" sortKey="uploaded" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Updated" sortKey="updated" sort={t.sort} onSort={t.onSort} />
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {t.rows.map((d) => (
                  <TR key={d.id}>
                    <TD className="max-w-72">
                      <p className="font-medium text-ink">
                        {d.title} <SampleBadge show={!!d.isSample} />
                      </p>
                      <p className="truncate text-xs text-slate-500" title={d.fileName}>
                        {d.fileName} · v{d.version}
                        {d.campus ? ` · ${d.campus}` : ""}
                      </p>
                    </TD>
                    <TD className="max-w-48 text-xs">
                      {d.category}
                      {retentionFor(d.category) ? (
                        <p className="mt-0.5 text-slate-500" title="Process Manual (Waste Disposal), Records">
                          Keep until {formatDate(addYears(d.createdAt.slice(0, 10), retentionFor(d.category)!.retentionYears))} · {retentionFor(d.category)!.disposal}
                        </p>
                      ) : null}
                    </TD>
                    <TD className="max-w-60 text-xs">{d.linkedType ? linkedLabel(d) : <Badge>Not linked</Badge>}</TD>
                    <TD className="whitespace-nowrap text-xs tabular">{formatBytes(d.sizeBytes)}</TD>
                    <TD className="whitespace-nowrap text-xs">
                      {formatDate(d.createdAt.slice(0, 10))}
                      <p className="text-slate-500">{d.uploadedBy}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-xs">{formatDate(d.updatedAt.slice(0, 10))}</TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-0.5">
                        <Button size="iconSm" variant="ghost" onClick={() => actions.view(d)} aria-label={`View ${d.title}`} title="View">
                          <Eye />
                        </Button>
                        <Button size="iconSm" variant="ghost" onClick={() => actions.download(d)} aria-label={`Download ${d.title}`} title="Download">
                          <Download />
                        </Button>
                        {can("edit") ? (
                          <Button size="iconSm" variant="ghost" onClick={() => setDialog({ kind: "edit", doc: d })} aria-label={`Edit details of ${d.title}`} title="Edit details">
                            <Pencil />
                          </Button>
                        ) : null}
                        {can("upload") ? (
                          <Button size="iconSm" variant="ghost" onClick={() => setDialog({ kind: "replace", doc: d })} aria-label={`Replace file of ${d.title}`} title="Replace file">
                            <RefreshCw />
                          </Button>
                        ) : null}
                        {can("delete") ? (
                          <Button size="iconSm" variant="ghost" className="hover:text-red-600" onClick={() => actions.remove(d)} aria-label={`Delete ${d.title}`} title="Delete">
                            <Trash2 />
                          </Button>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
        )}
        <Pagination page={t.page} pageCount={t.pageCount} onPage={t.setPage} total={t.filtered.length} pageSize={t.pageSize} />
      </Card>
      {dialog ? (
        <DocumentDialog
          key={dialog.kind + (dialog.doc?.id ?? "")}
          open
          onClose={() => setDialog(null)}
          editing={dialog.kind === "edit" ? dialog.doc : null}
          replacing={dialog.kind === "replace" ? dialog.doc : null}
        />
      ) : null}
    </div>
  );
}
