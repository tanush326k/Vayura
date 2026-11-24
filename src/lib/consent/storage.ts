import { ConsentSchema, Consent } from '@/lib/consent/types';

// IndexedDB constants for consent storage
const DB_NAME = 'vayura-consent';
const STORE_NAME = 'consent';
const SINGLETON_KEY = 'singleton';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment'));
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
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

/** Save consent decision (boolean). */
export async function saveConsent(consentGiven: boolean): Promise<void> {
  // Validate
  const consentObj: Consent = { consentGiven };
  ConsentSchema.parse(consentObj);
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(consentObj, SINGLETON_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Transaction error while saving consent'));
    };
    req.onerror = () => {
      reject(req.error ?? new Error('Failed to save consent'));
    };
  });
}

/** Load stored consent, or null if none. */
export async function loadConsent(): Promise<boolean | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(SINGLETON_KEY);
    req.onsuccess = () => {
      const result: Consent | undefined = req.result;
      resolve(result ? result.consentGiven : null);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to load consent'));
    tx.onerror = () => reject(tx.error ?? new Error('Transaction error while loading consent'));
    tx.oncomplete = () => db.close();
  });
}

/** Clear stored consent. */
export async function clearConsent(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(SINGLETON_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to clear consent'));
    tx.onerror = () => reject(tx.error ?? new Error('Transaction error while clearing consent'));
    tx.oncomplete = () => db.close();
  });
}
