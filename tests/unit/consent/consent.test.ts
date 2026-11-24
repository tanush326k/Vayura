import { describe, it, expect, beforeEach } from 'vitest';
import { saveConsent, loadConsent, clearConsent } from '@/lib/consent/storage';
import { saveProfile, loadProfile, clearProfile } from '@/lib/household/storage';
import { HouseholdProfile } from '@/lib/household/types';

function createIndexedDBMock({ openError = false, transactionError = false, requestError = false } = {}) {
  // Map of database name -> its in‑memory store map.
  const databaseStores = new Map<string, Map<string, any>>();

  class Request {
    onsuccess: (() => void) | null = null;
    onerror: (() => void) | null = null;
    result: any;
    private succeed: boolean;
    constructor(succeed: boolean, value?: any) {
      this.succeed = succeed;
      this.result = value;
    }
    trigger() {
      setTimeout(() => {
        if (this.succeed) this.onsuccess?.();
        else this.onerror?.();
      }, 0);
    }
  }

  class Transaction {
    onerror: (() => void) | null = null;
    oncomplete: (() => void) | null = null;
    private pending = 0;
    constructor(public mode: string) {}
    _increment() { this.pending++; }
    _decrement() {
      this.pending--;
      if (this.pending === 0) {
        setTimeout(() => this.oncomplete?.(), 0);
      }
    }
  }

  class Store {
    constructor(private tx: Transaction, private sharedStore: Map<string, any>) {}
    get(key: string) {
      const req = new Request(true, this.sharedStore.has(key) ? this.sharedStore.get(key) : null);
      this.tx._increment();
      const originalSuccess = req.onsuccess;
      req.onsuccess = () => {
        originalSuccess?.();
        this.tx._decrement();
      };
      const originalError = req.onerror;
      req.onerror = () => {
        originalError?.();
        this.tx.onerror?.();
        this.tx._decrement();
      };
      req.trigger();
      return req;
    }
    put(value: any, key: string) {
      const succeed = !requestError;
      const req = new Request(succeed);
      this.tx._increment();
      if (succeed) this.sharedStore.set(key, value);
      const originalSuccess = req.onsuccess;
      req.onsuccess = () => {
        originalSuccess?.();
        this.tx._decrement();
      };
      const originalError = req.onerror;
      req.onerror = () => {
        originalError?.();
        this.tx.onerror?.();
        this.tx._decrement();
      };
      req.trigger();
      return req;
    }
    delete(key: string) {
      const succeed = !requestError;
      const req = new Request(succeed);
      this.tx._increment();
      if (succeed) this.sharedStore.delete(key);
      const originalSuccess = req.onsuccess;
      req.onsuccess = () => {
        originalSuccess?.();
        this.tx._decrement();
      };
      const originalError = req.onerror;
      req.onerror = () => {
        originalError?.();
        this.tx.onerror?.();
        this.tx._decrement();
      };
      req.trigger();
      return req;
    }
  }

  const mock = {
    open: (_name: string, _version: number) => {
      const req = new Request(!openError, {});
      setTimeout(() => {
        if (openError) req.onerror?.();
        else req.onsuccess?.();
      }, 0);
      // Ensure a separate in‑memory store for each database name.
      let dbStore = databaseStores.get(_name);
      if (!dbStore) {
        dbStore = new Map<string, any>();
        databaseStores.set(_name, dbStore);
      }
      (req as any).result = {
        transaction: (_storeName: string, mode: string) => {
          const tx = new Transaction(mode);
          if (transactionError) {
            setTimeout(() => tx.onerror?.(), 0);
          }
          const store = new Store(tx, dbStore!);
          (tx as any).objectStore = () => store;
          return tx;
        },
        objectStoreNames: { contains: () => true },
        close: () => {}
      };
      return req as any;
    }
  } as any;

  return mock;
}

const sampleProfile: HouseholdProfile = {
  ventilationSchedule: [0, 12],
  indoorPlants: 2,
  hasAirPurifier: true,
};

describe('Consent storage', () => {
  beforeEach(async () => {
    globalThis.indexedDB = createIndexedDBMock();
    await clearConsent();
    await clearProfile();
  });

  it('defaults to not granted (null)', async () => {
    const consent = await loadConsent();
    expect(consent).toBeNull();
  });

  it('can grant consent and persist', async () => {
    await saveConsent(true);
    const consent = await loadConsent();
    expect(consent).toBe(true);
  });

  it('can revoke consent without deleting household profile', async () => {
    // Save profile first
    await saveProfile(sampleProfile);
    // Grant consent
    await saveConsent(true);
    // Revoke
    await clearConsent();
    const consent = await loadConsent();
    expect(consent).toBeNull();
    // Profile should still be retrievable
    const loaded = await loadProfile();
    expect(loaded).toEqual(sampleProfile);
  });

  it('storage failure does not grant consent implicitly', async () => {
    const original = globalThis.indexedDB;

    try {
      // @ts-ignore - deliberately simulate unavailable browser storage
      globalThis.indexedDB = undefined;

      await expect(saveConsent(true)).rejects.toThrow();
      await expect(loadConsent()).rejects.toThrow();
    } finally {
      globalThis.indexedDB = original;
    }

    expect(await loadConsent()).toBeNull();
  });
});
