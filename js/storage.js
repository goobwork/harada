// Clean StorageAdapter abstraction — ready for future user accounts & cloud sync
export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = "harada_app_state_v1";

export class StorageAdapter {
  load() { throw new Error("Not implemented"); }
  save(_data) { throw new Error("Not implemented"); }
  clear() { throw new Error("Not implemented"); }
}

export class LocalStorageAdapter extends StorageAdapter {
  constructor(key = STORAGE_KEY) {
    super();
    this.key = key;
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch {
      return null;
    }
  }

  save(data) {
    try {
      const payload = {
        ...data,
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString()
      };
      window.localStorage.setItem(this.key, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  clear() {
    try {
      window.localStorage.removeItem(this.key);
      return true;
    } catch {
      return false;
    }
  }
}

export function validateImportPayload(raw) {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "File is not a valid JSON object." };
  }
  const state = raw.data && typeof raw.data === "object" ? raw.data : raw;
  if (!Array.isArray(state.goals)) {
    return { ok: false, error: "Missing goals array in backup file." };
  }
  return { ok: true, state };
}
