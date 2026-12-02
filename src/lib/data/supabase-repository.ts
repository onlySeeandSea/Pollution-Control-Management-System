import { ENTITY_NAMES, type EntityMap, type EntityName } from "@/lib/types";
import { uid } from "@/lib/utils";
import { emptySnapshot, type DataSnapshot, type Repository } from "./repository";
import { getSupabase, STORAGE_BUCKET } from "./supabase-client";

/** camelCase → snake_case for top-level keys only (JSON column contents stay as-is). */
function toRow(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    out[k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase())] = v === "" && isDateKey(k) ? null : v;
  }
  return out;
}

function fromRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())] = v === null && !isNullableNumberKey(k) ? "" : v;
  }
  return out as T;
}

// Empty strings for date columns must be sent as NULL to PostgreSQL.
const DATE_KEYS = new Set([
  "designationDate", "accreditationDate", "basicTrainingDate", "competencyAssessedOn", "dateCompleted",
  "dueDate", "submittedDate", "occurredAt", "reportedToEmbAt", "lastInspectionDate", "targetDate",
  "implementationDate", "startDate", "submittedAt", "dateIssued", "expiryDate", "sampleDate", "resultsDate",
  "inspectionDate", "followUpDate", "eventDate", "reviewedDate", "dispositionDate",
]);
function isDateKey(k: string) {
  return DATE_KEYS.has(k);
}
// Numeric columns where NULL is meaningful.
function isNullableNumberKey(k: string) {
  return k === "amount_kg" || k === "hours";
}

function fail(error: { message: string } | null, what: string): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

export function createSupabaseRepository(): Repository {
  const sb = getSupabase();
  return {
    mode: "supabase",
    async loadAll(): Promise<DataSnapshot> {
      const snap = emptySnapshot();
      await Promise.all(
        ENTITY_NAMES.map(async (e) => {
          const query = sb.from(e).select("*").order("created_at", { ascending: true });
          const { data, error } = e === "audit_logs" ? await query.limit(500) : await query;
          fail(error, `Loading ${e}`);
          (snap as Record<EntityName, unknown[]>)[e] = ((data ?? []) as Record<string, unknown>[]).map((r) => fromRow(r));
        }),
      );
      return snap;
    },
    async insert<K extends EntityName>(entity: K, record: EntityMap[K]) {
      const { data, error } = await sb.from(entity).insert(toRow(record as unknown as Record<string, unknown>)).select().single();
      fail(error, `Saving ${entity}`);
      return fromRow<EntityMap[K]>(data as Record<string, unknown>);
    },
    async insertMany(entity, records) {
      if (!records.length) return;
      for (let i = 0; i < records.length; i += 500) {
        const chunk = records.slice(i, i + 500).map((r) => toRow(r as unknown as Record<string, unknown>));
        const { error } = await sb.from(entity).insert(chunk);
        fail(error, `Saving ${entity}`);
      }
    },
    async update<K extends EntityName>(entity: K, id: string, patch: Partial<EntityMap[K]>) {
      const row = toRow({ ...(patch as Record<string, unknown>), updatedAt: new Date().toISOString() });
      delete row.id;
      const { data, error } = await sb.from(entity).update(row).eq("id", id).select().single();
      fail(error, `Updating ${entity}`);
      return fromRow<EntityMap[K]>(data as Record<string, unknown>);
    },
    async remove(entity, id) {
      const { error } = await sb.from(entity).delete().eq("id", id);
      fail(error, `Deleting from ${entity}`);
    },
    async removeMany(entity, ids) {
      if (!ids.length) return;
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from(entity).delete().in("id", ids.slice(i, i + 200));
        fail(error, `Deleting from ${entity}`);
      }
    },
    async uploadFile(file, fileName) {
      const safe = fileName.replace(/[^\w.\-]+/g, "_");
      const path = `${new Date().getFullYear()}/${uid()}/${safe}`;
      const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: false, contentType: file.type || undefined });
      fail(error, "Uploading file");
      return path;
    },
    async getFile(path) {
      const { data, error } = await sb.storage.from(STORAGE_BUCKET).download(path);
      fail(error, "Downloading file");
      if (!data) throw new Error("File not found.");
      return data;
    },
    async deleteFile(path) {
      const { error } = await sb.storage.from(STORAGE_BUCKET).remove([path]);
      fail(error, "Deleting file");
    },
    async clearAll() {
      return false;
    },
  };
}
