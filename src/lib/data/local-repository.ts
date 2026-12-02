import { ENTITY_NAMES, type EntityMap, type EntityName } from "@/lib/types";
import { nowIso, uid } from "@/lib/utils";
import { emptySnapshot, type DataSnapshot, type Repository } from "./repository";

const PREFIX = "pcms:v1:";
const DB_NAME = "pcms-files";
const STORE = "files";

function key(entity: EntityName) {
  return PREFIX + entity;
}

function read<K extends EntityName>(entity: K): EntityMap[K][] {
  try {
    const raw = window.localStorage.getItem(key(entity));
    return raw ? (JSON.parse(raw) as EntityMap[K][]) : [];
  } catch {
    return [];
  }
}

function write<K extends EntityName>(entity: K, rows: EntityMap[K][]) {
  try {
    window.localStorage.setItem(key(entity), JSON.stringify(rows));
  } catch (e) {
    throw new Error(
      "Browser storage is full or unavailable. Remove some records or connect Supabase for persistent storage. " +
        (e instanceof Error ? e.message : ""),
    );
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open file storage."));
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error("File storage error."));
    tx.oncomplete = () => db.close();
  });
}

export function createLocalRepository(): Repository {
  return {
    mode: "demo",
    async loadAll(): Promise<DataSnapshot> {
      const snap = emptySnapshot();
      for (const e of ENTITY_NAMES) {
        (snap as Record<EntityName, unknown[]>)[e] = read(e);
      }
      return snap;
    },
    async insert(entity, record) {
      const rows = read(entity);
      rows.push(record);
      write(entity, rows);
      return record;
    },
    async insertMany(entity, records) {
      const rows = read(entity);
      write(entity, rows.concat(records));
    },
    async update(entity, id, patch) {
      const rows = read(entity);
      const idx = rows.findIndex((r) => r.id === id);
      if (idx < 0) throw new Error("Record not found.");
      const next = { ...rows[idx], ...patch, id, updatedAt: nowIso() };
      rows[idx] = next;
      write(entity, rows);
      return next;
    },
    async remove(entity, id) {
      write(
        entity,
        read(entity).filter((r) => r.id !== id),
      );
    },
    async removeMany(entity, ids) {
      const set = new Set(ids);
      write(
        entity,
        read(entity).filter((r) => !set.has(r.id)),
      );
    },
    async uploadFile(file, fileName) {
      const path = `local/${uid()}/${fileName}`;
      await idb("readwrite", (s) => s.put(file, path));
      return path;
    },
    async getFile(path) {
      const blob = await idb<Blob | undefined>("readonly", (s) => s.get(path));
      if (!blob) throw new Error("File not found in browser storage.");
      return blob;
    },
    async deleteFile(path) {
      await idb("readwrite", (s) => s.delete(path));
    },
    async clearAll() {
      for (const e of ENTITY_NAMES) window.localStorage.removeItem(key(e));
      try {
        await idb("readwrite", (s) => s.clear());
      } catch {
        /* ignore */
      }
      return true;
    },
  };
}
