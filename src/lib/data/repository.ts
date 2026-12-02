import type { EntityMap, EntityName } from "@/lib/types";

export type DataSnapshot = { [K in EntityName]: EntityMap[K][] };

export type DataMode = "demo" | "supabase";

/**
 * Persistence boundary. Two implementations:
 *  - LocalRepository: browser localStorage (records) + IndexedDB (files). Demonstration Mode.
 *  - SupabaseRepository: Supabase PostgreSQL + Storage, protected by RLS.
 */
export interface Repository {
  mode: DataMode;
  loadAll(): Promise<DataSnapshot>;
  insert<K extends EntityName>(entity: K, record: EntityMap[K]): Promise<EntityMap[K]>;
  insertMany<K extends EntityName>(entity: K, records: EntityMap[K][]): Promise<void>;
  update<K extends EntityName>(entity: K, id: string, patch: Partial<EntityMap[K]>): Promise<EntityMap[K]>;
  remove(entity: EntityName, id: string): Promise<void>;
  removeMany(entity: EntityName, ids: string[]): Promise<void>;
  uploadFile(file: Blob, fileName: string): Promise<string>;
  getFile(storagePath: string): Promise<Blob>;
  deleteFile(storagePath: string): Promise<void>;
  /** Demo mode: wipe everything. Supabase: not supported (returns false). */
  clearAll(): Promise<boolean>;
}

export function emptySnapshot(): DataSnapshot {
  return {
    profiles: [],
    app_settings: [],
    pco_officers: [],
    pco_trainings: [],
    compliance_records: [],
    incident_reports: [],
    env_facilities: [],
    aop_plans: [],
    aop_activities: [],
    aop_indicators: [],
    aop_accomplishments: [],
    wacs_studies: [],
    wacs_entries: [],
    waste_generation_logs: [],
    env_permits: [],
    monitoring_results: [],
    policy_inspections: [],
    event_waste_plans: [],
    waste_dispositions: [],
    documents: [],
    audit_logs: [],
  };
}

export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let repoPromise: Promise<Repository> | null = null;

export function getRepository(): Promise<Repository> {
  if (!repoPromise) {
    repoPromise = supabaseConfigured()
      ? import("./supabase-repository").then((m) => m.createSupabaseRepository())
      : import("./local-repository").then((m) => m.createLocalRepository());
  }
  return repoPromise;
}
