"use client";

import { useMemo, useRef, useState } from "react";
import { Download, Eye, Paperclip, Pencil, RefreshCw, Trash2, Upload } from "lucide-react";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { downloadBlob, openBlob } from "@/lib/export/download";
import { ALLOWED_EXTENSIONS, DOCUMENT_CATEGORIES, MAX_UPLOAD_BYTES } from "@/lib/reference/institution";
import type { DocumentRecord, LinkedType } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/utils";

export const LINK_LABELS: Record<Exclude<LinkedType, "">, string> = {
  aop_activity: "AOP activity",
  wacs_study: "WACS study",
  pco_officer: "PCO profile",
  compliance_record: "Compliance record",
  incident_report: "Incident report",
  env_permit: "Permit / registration",
  event_waste_plan: "Event waste plan",
  policy_inspection: "Policy inspection",
};

export function validateFile(file: File | null): string {
  if (!file) return "Choose a file to upload.";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) return `File type .${ext} is not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}.`;
  if (file.size > MAX_UPLOAD_BYTES) return `File is ${formatBytes(file.size)}; the limit is ${formatBytes(MAX_UPLOAD_BYTES)}.`;
  if (file.size === 0) return "The file is empty.";
  return "";
}

/** Options for linking a document to a record. */
export function useLinkOptions() {
  const { data } = useData();
  return useMemo(() => {
    const opts: Record<Exclude<LinkedType, "">, { id: string; label: string }[]> = {
      aop_activity: [...data.aop_activities].sort((a, b) => a.seq - b.seq).map((a) => ({ id: a.id, label: `Activity ${a.seq}: ${a.objective.slice(0, 70)}` })),
      wacs_study: data.wacs_studies.map((s) => ({ id: s.id, label: s.title })),
      pco_officer: data.pco_officers.map((o) => ({ id: o.id, label: `${o.fullName} — ${o.campus}` })),
      compliance_record: data.compliance_records.map((c) => ({ id: c.id, label: c.title })),
      incident_report: data.incident_reports.map((i) => ({ id: i.id, label: `${i.incidentType.slice(0, 40)} — ${formatDate(i.occurredAt)}` })),
      env_permit: data.env_permits.map((p) => ({ id: p.id, label: `${p.permitNo} — ${p.permitType}` })),
      event_waste_plan: data.event_waste_plans.map((e) => ({ id: e.id, label: `${e.eventName} — ${formatDate(e.eventDate)}` })),
      policy_inspection: data.policy_inspections.map((i) => ({ id: i.id, label: `${i.unit} — ${formatDate(i.inspectionDate)}` })),
    };
    return opts;
  }, [data]);
}

export function useLinkedLabel() {
  const opts = useLinkOptions();
  return (d: Pick<DocumentRecord, "linkedType" | "linkedId">) => {
    if (!d.linkedType) return "";
    const o = opts[d.linkedType]?.find((x) => x.id === d.linkedId);
    return o ? `${LINK_LABELS[d.linkedType]}: ${o.label}` : `${LINK_LABELS[d.linkedType]} (record removed)`;
  };
}

export function useDocumentActions() {
  const { getDocumentBlob, deleteDocument } = useData();
  const { toast, confirm } = useFeedback();
  return {
    async view(doc: DocumentRecord) {
      try {
        openBlob(await getDocumentBlob(doc));
      } catch (e) {
        toast.error("Could not open file", e instanceof Error ? e.message : String(e));
      }
    },
    async download(doc: DocumentRecord) {
      try {
        downloadBlob(await getDocumentBlob(doc), doc.fileName);
      } catch (e) {
        toast.error("Could not download file", e instanceof Error ? e.message : String(e));
      }
    },
    async remove(doc: DocumentRecord) {
      const ok = await confirm({
        title: "Delete document?",
        description: `"${doc.title}" and its file will be permanently removed.`,
        confirmLabel: "Delete",
        destructive: true,
      });
      if (!ok) return false;
      try {
        await deleteDocument(doc);
        toast.success("Document deleted");
        return true;
      } catch (e) {
        toast.error("Delete failed", e instanceof Error ? e.message : String(e));
        return false;
      }
    },
  };
}

interface UploadDefaults {
  category?: string;
  linkedType?: LinkedType;
  linkedId?: string;
  campus?: string;
  title?: string;
}

/** Upload a new document, edit its details, or replace its file. */
export function DocumentDialog({
  open,
  onClose,
  defaults,
  editing,
  replacing,
  lockLink,
}: {
  open: boolean;
  onClose: () => void;
  defaults?: UploadDefaults;
  editing?: DocumentRecord | null;
  replacing?: DocumentRecord | null;
  lockLink?: boolean;
}) {
  const { uploadDocument, update, replaceDocumentFile, settings } = useData();
  const { toast } = useFeedback();
  const linkOptions = useLinkOptions();
  const fileRef = useRef<HTMLInputElement>(null);
  const src = editing ?? null;
  const [title, setTitle] = useState(src?.title ?? defaults?.title ?? "");
  const [category, setCategory] = useState(src?.category ?? defaults?.category ?? DOCUMENT_CATEGORIES[0].name);
  const [description, setDescription] = useState(src?.description ?? "");
  const [campus, setCampus] = useState(src?.campus ?? defaults?.campus ?? "");
  const [linkedType, setLinkedType] = useState<LinkedType>(src?.linkedType ?? defaults?.linkedType ?? "");
  const [linkedId, setLinkedId] = useState(src?.linkedId ?? defaults?.linkedId ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const mode = replacing ? "replace" : editing ? "edit" : "upload";

  async function save() {
    const e: Record<string, string> = {};
    if (mode !== "replace") {
      if (!title.trim()) e.title = "Title is required.";
      if (!category) e.category = "Choose a category.";
      if (linkedType && !linkedId) e.linkedId = "Choose the record to link, or set the link type to none.";
    }
    if (mode !== "edit") {
      const fe = validateFile(file);
      if (fe) e.file = fe;
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (mode === "replace" && replacing && file) {
        await replaceDocumentFile(replacing, file);
        toast.success("File replaced", `Now version ${replacing.version + 1}.`);
      } else if (mode === "edit" && editing) {
        await update("documents", editing.id, { title: title.trim(), category, description, campus, linkedType, linkedId: linkedType ? linkedId : "" }, { audit: `Edited document "${title.trim()}"` });
        toast.success("Document details saved");
      } else if (file) {
        await uploadDocument(file, { title: title.trim(), category, description, campus, linkedType, linkedId: linkedType ? linkedId : "", isSample: false });
        toast.success("Document uploaded", file.name);
      }
      onClose();
    } catch (err) {
      toast.error("Could not save document", err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={mode === "replace" ? `Replace file — ${replacing?.title}` : mode === "edit" ? "Edit document details" : "Upload document"}
      description={mode === "replace" ? `Current file: ${replacing?.fileName} (v${replacing?.version}). The new file becomes the next version.` : `Allowed: ${ALLOWED_EXTENSIONS.join(", ")} · max ${formatBytes(MAX_UPLOAD_BYTES)}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            {mode === "replace" ? <RefreshCw /> : mode === "edit" ? <Pencil /> : <Upload />}
            {mode === "replace" ? "Replace file" : mode === "edit" ? "Save details" : "Upload"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {mode !== "edit" ? (
          <Field label="File" htmlFor="doc-file" required error={errors.file} className="sm:col-span-2">
            <input
              ref={fileRef}
              id="doc-file"
              type="file"
              accept={ALLOWED_EXTENSIONS.map((x) => "." + x).join(",")}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                if (f && !title && mode === "upload") setTitle(f.name.replace(/\.[^.]+$/, ""));
                setErrors((x) => ({ ...x, file: validateFile(f) }));
              }}
              className="block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
            />
          </Field>
        ) : null}
        {mode !== "replace" ? (
          <>
            <Field label="Title" htmlFor="doc-title" required error={errors.title} className="sm:col-span-2">
              <Input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} />
            </Field>
            <Field label="Category" htmlFor="doc-cat" required error={errors.category} hint={DOCUMENT_CATEGORIES.find((c) => c.name === category)?.basis}>
              <Select id="doc-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c.name}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Campus" htmlFor="doc-campus">
              <Select id="doc-campus" value={campus} onChange={(e) => setCampus(e.target.value)}>
                <option value="">—</option>
                {settings.campuses.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Link to" htmlFor="doc-ltype">
              <Select
                id="doc-ltype"
                value={linkedType}
                disabled={lockLink}
                onChange={(e) => {
                  setLinkedType(e.target.value as LinkedType);
                  setLinkedId("");
                }}
              >
                <option value="">Not linked</option>
                {Object.entries(LINK_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Linked record" htmlFor="doc-lid" error={errors.linkedId}>
              <Select id="doc-lid" value={linkedId} disabled={!linkedType || lockLink} onChange={(e) => setLinkedId(e.target.value)} aria-invalid={!!errors.linkedId}>
                <option value="">{linkedType ? "Choose…" : "—"}</option>
                {linkedType
                  ? linkOptions[linkedType].map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))
                  : null}
              </Select>
            </Field>
            <Field label="Description" htmlFor="doc-desc" className="sm:col-span-2">
              <Textarea id="doc-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </Field>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}

/** Documents linked to one record, with upload/view/download/replace/delete. */
export function LinkedDocuments({
  linkedType,
  linkedId,
  defaultCategory,
  campus,
  title = "Supporting documents",
}: {
  linkedType: Exclude<LinkedType, "">;
  linkedId: string;
  defaultCategory?: string;
  campus?: string;
  title?: string;
}) {
  const { data } = useData();
  const { can } = useAuth();
  const actions = useDocumentActions();
  const [dialog, setDialog] = useState<{ kind: "upload" | "replace"; doc?: DocumentRecord } | null>(null);
  const docs = data.documents.filter((d) => d.linkedType === linkedType && d.linkedId === linkedId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Paperclip className="size-4 text-slate-400" /> {title}
          <Badge>{docs.length}</Badge>
        </h3>
        {can("upload") ? (
          <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: "upload" })}>
            <Upload /> Upload
          </Button>
        ) : null}
      </div>
      {docs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">No documents attached yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
              <div className="min-w-0 flex-1 basis-52">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                  {d.title} <SampleBadge show={!!d.isSample} />
                </p>
                <p className="break-words text-xs text-slate-500">
                  {d.category} · {d.fileName} · {formatBytes(d.sizeBytes)} · v{d.version} · {formatDate(d.updatedAt.slice(0, 10))}
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="iconSm" variant="ghost" onClick={() => actions.view(d)} aria-label={`View ${d.title}`} title="View">
                  <Eye />
                </Button>
                <Button size="iconSm" variant="ghost" onClick={() => actions.download(d)} aria-label={`Download ${d.title}`} title="Download">
                  <Download />
                </Button>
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
            </li>
          ))}
        </ul>
      )}
      {dialog ? (
        <DocumentDialog
          key={dialog.kind + (dialog.doc?.id ?? "")}
          open
          onClose={() => setDialog(null)}
          replacing={dialog.kind === "replace" ? dialog.doc : null}
          defaults={{ linkedType, linkedId, category: defaultCategory, campus }}
          lockLink
        />
      ) : null}
    </div>
  );
}

export function NoDocuments() {
  return <EmptyState title="No documents" description="Upload a file to get started." />;
}
