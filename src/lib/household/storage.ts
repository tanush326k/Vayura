import { HouseholdProfile, HouseholdProfileSchema } from "./types";

// Constants for IndexedDB
const DB_NAME = "vayura-household";
const STORE_NAME = "profile";
const SINGLETON_KEY = "singleton";

/** Helper to open (or create) the IndexedDB database */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this environment"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

/** Save a validated household profile */
export async function saveProfile(profile: HouseholdProfile): Promise<void> {
  // Validate before persisting
  HouseholdProfileSchema.parse(profile);
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(profile, SINGLETON_KEY);
    // Resolve only when transaction completes successfully
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Transaction error while saving"));
    };
    // Also propagate request errors (should abort transaction)
    req.onerror = () => {
      // Transaction will also fire onerror, but ensure rejection if it hasn't
      reject(req.error ?? new Error("Failed to save profile"));
    };
  });
}


/** Load the stored profile, returning null if none exists */
export async function loadProfile(): Promise<HouseholdProfile | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(SINGLETON_KEY);
    req.onsuccess = () => {
      const result = req.result ?? null;
      resolve(result);
    };
    req.onerror = () => reject(req.error ?? new Error("Failed to load profile"));
    tx.onerror = () => reject(tx.error ?? new Error("Transaction error while loading"));
    tx.oncomplete = () => db.close();
  });
}

/** Remove the stored profile */
export async function clearProfile(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(SINGLETON_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("Failed to clear profile"));
    tx.onerror = () => reject(tx.error ?? new Error("Transaction error while clearing"));
    tx.oncomplete = () => db.close();
  });
}
