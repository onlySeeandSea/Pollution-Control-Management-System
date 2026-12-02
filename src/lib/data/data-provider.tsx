"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppSettings, AuditLog, DocumentRecord, EntityMap, EntityName, NewRecord } from "@/lib/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { nowIso, uid } from "@/lib/utils";
import { emptySnapshot, getRepository, type DataMode, type DataSnapshot, type Repository } from "./repository";
import { defaultSettings, ensureReferenceData, removeSampleData, seedRepository } from "./seed";

export const ENTITY_LABELS: Record<EntityName, string> = {
  profiles: "User",
  app_settings: "Settings",
  pco_officers: "PCO profile",
  pco_trainings: "Training record",
  compliance_records: "Compliance record",
  incident_reports: "Incident report",
  env_facilities: "Environmental facility",
  aop_plans: "AOP plan",
  aop_activities: "AOP activity",
  aop_indicators: "AOP indicator",
  aop_accomplishments: "AOP accomplishment",
  wacs_studies: "WACS study",
  wacs_entries: "WACS entry",
  waste_generation_logs: "Waste generation log",
  env_permits: "Permit / registration",
  monitoring_results: "Monitoring result",
  policy_inspections: "Policy compliance inspection",
  event_waste_plans: "Event waste management plan",
  waste_dispositions: "Waste disposition record",
  documents: "Document",
  audit_logs: "Audit log",
};

/** Children removed together with a parent (mirrors ON DELETE CASCADE in the schema). */
const CASCADE: Partial<Record<EntityName, { entity: EntityName; field: string }[]>> = {
  wacs_studies: [{ entity: "wacs_entries", field: "studyId" }],
  aop_activities: [
    { entity: "aop_accomplishments", field: "activityId" },
    { entity: "aop_indicators", field: "activityId" },
  ],
  aop_indicators: [{ entity: "aop_accomplishments", field: "indicatorId" }],
  pco_officers: [{ entity: "pco_trainings", field: "officerId" }],
  env_permits: [{ entity: "monitoring_results", field: "permitId" }],
};

const LINK_TYPE: Partial<Record<EntityName, DocumentRecord["linkedType"]>> = {
  aop_activities: "aop_activity",
  wacs_studies: "wacs_study",
  pco_officers: "pco_officer",
  compliance_records: "compliance_record",
  incident_reports: "incident_report",
  env_permits: "env_permit",
  event_waste_plans: "event_waste_plan",
  policy_inspections: "policy_inspection",
};

interface MutateOpts {
  /** Audit summary. Set to false to skip logging. */
  audit?: string | false;
}

export interface DataContextValue {
  ready: boolean;
  error: string | null;
  mode: DataMode;
  data: DataSnapshot;
  settings: AppSettings;
  isEmpty: boolean;
  create<K extends EntityName>(entity: K, input: NewRecord<EntityMap[K]>, opts?: MutateOpts): Promise<EntityMap[K]>;
  createMany<K extends EntityName>(entity: K, inputs: NewRecord<EntityMap[K]>[], opts?: MutateOpts): Promise<EntityMap[K][]>;
  update<K extends EntityName>(entity: K, id: string, patch: Partial<EntityMap[K]>, opts?: MutateOpts): Promise<EntityMap[K]>;
  remove(entity: EntityName, id: string, opts?: MutateOpts): Promise<void>;
  removeMany(entity: EntityName, ids: string[], opts?: MutateOpts): Promise<void>;
  saveSettings(patch: Partial<AppSettings>): Promise<void>;
  uploadDocument(file: File, meta: Omit<DocumentRecord, "id" | "createdAt" | "updatedAt" | "fileName" | "mimeType" | "sizeBytes" | "storagePath" | "version" | "uploadedBy">): Promise<DocumentRecord>;
  replaceDocumentFile(doc: DocumentRecord, file: File): Promise<DocumentRecord>;
  deleteDocument(doc: DocumentRecord): Promise<void>;
  getDocumentBlob(doc: DocumentRecord): Promise<Blob>;
  log(action: AuditLog["action"], entity: string, entityId: string, summary: string): Promise<void>;
  reload(): Promise<void>;
  resetDemo(withSample: boolean): Promise<void>;
  loadSample(): Promise<void>;
  removeSample(): Promise<void>;
  initializeReference(): Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, mode: authMode } = useAuth();
  const [data, setData] = useState<DataSnapshot>(emptySnapshot);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const repoRef = useRef<Repository | null>(null);
  const dataRef = useRef<DataSnapshot>(data);
  dataRef.current = data;
  const actor = user?.fullName ?? "System";

  const repo = useCallback(async () => {
    if (!repoRef.current) repoRef.current = await getRepository();
    return repoRef.current;
  }, []);

  const reload = useCallback(async () => {
    const r = await repo();
    const snap = await r.loadAll();
    setData(snap);
  }, [repo]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const r = await repo();
        let snap = await r.loadAll();
        // Demonstration Mode: first visit → load reference documents + clearly flagged sample data.
        if (r.mode === "demo" && snap.app_settings.length === 0) {
          await seedRepository(r, { sample: true, includeProfiles: true });
          snap = await r.loadAll();
        } else if (r.mode === "demo" && (await ensureReferenceData(r, snap))) {
          snap = await r.loadAll();
        }
        if (active) {
          setData(snap);
          setError(null);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, repo]);

  const patchState = useCallback(<K extends EntityName>(entity: K, fn: (rows: EntityMap[K][]) => EntityMap[K][]) => {
    setData((prev) => ({ ...prev, [entity]: fn(prev[entity] as EntityMap[K][]) }));
  }, []);

  const log = useCallback(
    async (action: AuditLog["action"], entity: string, entityId: string, summary: string) => {
      try {
        const r = await repo();
        const t = nowIso();
        const row: AuditLog = { id: uid(), createdAt: t, updatedAt: t, actor, action, entity, entityId, summary, isSample: false };
        await r.insert("audit_logs", row);
        patchState("audit_logs", (rows) => [...rows, row].slice(-500));
      } catch {
        /* audit failures never block the user action */
      }
    },
    [repo, actor, patchState],
  );

  const create = useCallback(
    async <K extends EntityName>(entity: K, input: NewRecord<EntityMap[K]>, opts?: MutateOpts) => {
      const r = await repo();
      const t = nowIso();
      const record = { isSample: false, ...input, id: input.id ?? uid(), createdAt: t, updatedAt: t } as unknown as EntityMap[K];
      const saved = await r.insert(entity, record);
      patchState(entity, (rows) => [...rows, saved]);
      if (opts?.audit !== false) await log("create", entity, saved.id, opts?.audit ?? `Created ${ENTITY_LABELS[entity].toLowerCase()}`);
      return saved;
    },
    [repo, patchState, log],
  );

  const createMany = useCallback(
    async <K extends EntityName>(entity: K, inputs: NewRecord<EntityMap[K]>[], opts?: MutateOpts) => {
      const r = await repo();
      const t = nowIso();
      const records = inputs.map((input) => ({ isSample: false, ...input, id: input.id ?? uid(), createdAt: t, updatedAt: t }) as unknown as EntityMap[K]);
      await r.insertMany(entity, records);
      patchState(entity, (rows) => [...rows, ...records]);
      if (opts?.audit !== false && records.length) await log("create", entity, "", opts?.audit ?? `Created ${records.length} ${ENTITY_LABELS[entity].toLowerCase()} record(s)`);
      return records;
    },
    [repo, patchState, log],
  );

  const update = useCallback(
    async <K extends EntityName>(entity: K, id: string, patch: Partial<EntityMap[K]>, opts?: MutateOpts) => {
      const r = await repo();
      const saved = await r.update(entity, id, patch);
      patchState(entity, (rows) => rows.map((row) => (row.id === id ? saved : row)));
      if (opts?.audit !== false) await log("update", entity, id, opts?.audit ?? `Updated ${ENTITY_LABELS[entity].toLowerCase()}`);
      return saved;
    },
    [repo, patchState, log],
  );

  const removeInternal = useCallback(
    async (entity: EntityName, ids: string[]) => {
      if (!ids.length) return;
      const r = await repo();
      for (const child of CASCADE[entity] ?? []) {
        const rows = dataRef.current[child.entity] as unknown as Record<string, unknown>[];
        const childIds = rows.filter((row) => ids.includes(String(row[child.field]))).map((row) => String(row.id));
        await removeInternal(child.entity, childIds);
      }
      await r.removeMany(entity, ids);
      patchState(entity, (rows) => rows.filter((row) => !ids.includes(row.id)));
      // Unlink documents that pointed to removed records (files are kept).
      const lt = LINK_TYPE[entity];
      if (lt) {
        for (const d of dataRef.current.documents.filter((d) => d.linkedType === lt && ids.includes(d.linkedId))) {
          const saved = await r.update("documents", d.id, { linkedType: "", linkedId: "" });
          patchState("documents", (rows) => rows.map((row) => (row.id === d.id ? saved : row)));
        }
      }
    },
    [repo, patchState],
  );

  const remove = useCallback(
    async (entity: EntityName, id: string, opts?: MutateOpts) => {
      await removeInternal(entity, [id]);
      if (opts?.audit !== false) await log("delete", entity, id, opts?.audit ?? `Deleted ${ENTITY_LABELS[entity].toLowerCase()}`);
    },
    [removeInternal, log],
  );

  const removeMany = useCallback(
    async (entity: EntityName, ids: string[], opts?: MutateOpts) => {
      await removeInternal(entity, ids);
      if (opts?.audit !== false && ids.length) await log("delete", entity, "", opts?.audit ?? `Deleted ${ids.length} ${ENTITY_LABELS[entity].toLowerCase()} record(s)`);
    },
    [removeInternal, log],
  );

  const settings = useMemo<AppSettings>(() => data.app_settings[0] ?? defaultSettings(), [data.app_settings]);

  const saveSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      if (dataRef.current.app_settings.length === 0) {
        await create("app_settings", { ...defaultSettings(), ...patch, id: "app" }, { audit: "Saved settings" });
      } else {
        await update("app_settings", "app", patch, { audit: "Updated settings" });
      }
    },
    [create, update],
  );

  const uploadDocument = useCallback<DataContextValue["uploadDocument"]>(
    async (file, meta) => {
      const r = await repo();
      const storagePath = await r.uploadFile(file, file.name);
      const doc = await create(
        "documents",
        { ...meta, fileName: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, storagePath, version: 1, uploadedBy: actor },
        { audit: false },
      );
      await log("upload", "documents", doc.id, `Uploaded "${doc.title}" (${file.name})`);
      return doc;
    },
    [repo, create, log, actor],
  );

  const replaceDocumentFile = useCallback<DataContextValue["replaceDocumentFile"]>(
    async (doc, file) => {
      const r = await repo();
      const storagePath = await r.uploadFile(file, file.name);
      const saved = await update(
        "documents",
        doc.id,
        { fileName: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, storagePath, version: doc.version + 1, uploadedBy: actor },
        { audit: false },
      );
      await r.deleteFile(doc.storagePath).catch(() => undefined);
      await log("replace", "documents", doc.id, `Replaced file of "${doc.title}" (v${saved.version})`);
      return saved;
    },
    [repo, update, log, actor],
  );

  const deleteDocument = useCallback<DataContextValue["deleteDocument"]>(
    async (doc) => {
      const r = await repo();
      await r.deleteFile(doc.storagePath).catch(() => undefined);
      await remove("documents", doc.id, { audit: `Deleted document "${doc.title}"` });
    },
    [repo, remove],
  );

  const getDocumentBlob = useCallback(async (doc: DocumentRecord) => {
    const r = await repo();
    return r.getFile(doc.storagePath);
  }, [repo]);

  const resetDemo = useCallback(
    async (withSample: boolean) => {
      const r = await repo();
      const ok = await r.clearAll();
      if (!ok) throw new Error("Reset is only available in Demonstration Mode.");
      await seedRepository(r, { sample: withSample, includeProfiles: true });
      setData(await r.loadAll());
      await log("reset", "all", "", withSample ? "Reset demonstration data (reference + sample)" : "Reset to reference data only");
    },
    [repo, log],
  );

  const loadSample = useCallback(async () => {
    const r = await repo();
    await seedRepository(r, { sample: true, includeProfiles: false, existing: dataRef.current });
    setData(await r.loadAll());
    await log("import", "all", "", "Loaded sample (demonstration) records");
  }, [repo, log]);

  const removeSample = useCallback(async () => {
    const r = await repo();
    await removeSampleData(r, dataRef.current);
    setData(await r.loadAll());
    await log("delete", "all", "", "Removed all sample (demonstration) records");
  }, [repo, log]);

  const initializeReference = useCallback(async () => {
    const r = await repo();
    await seedRepository(r, { sample: false, includeProfiles: false, existing: dataRef.current });
    await ensureReferenceData(r, await r.loadAll());
    setData(await r.loadAll());
    await log("import", "all", "", "Loaded reference data (AOP 2028, WACS workbook, EMB permits)");
  }, [repo, log]);

  const value = useMemo<DataContextValue>(
    () => ({
      ready,
      error,
      mode: authMode,
      data,
      settings,
      isEmpty: data.aop_plans.length === 0 || data.env_permits.length === 0,
      create,
      createMany,
      update,
      remove,
      removeMany,
      saveSettings,
      uploadDocument,
      replaceDocumentFile,
      deleteDocument,
      getDocumentBlob,
      log,
      reload,
      resetDemo,
      loadSample,
      removeSample,
      initializeReference,
    }),
    [ready, error, authMode, data, settings, create, createMany, update, remove, removeMany, saveSettings, uploadDocument, replaceDocumentFile, deleteDocument, getDocumentBlob, log, reload, resetDemo, loadSample, removeSample, initializeReference],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
