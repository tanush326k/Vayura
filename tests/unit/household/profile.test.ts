import { describe, it, expect, beforeEach } from "vitest";
import { saveProfile, loadProfile, clearProfile } from "@/lib/household/storage";
import { HouseholdProfile } from "@/lib/household/types";

/**
 * Simple in‑memory IndexedDB mock for the household storage implementation.
 * The mock mimics the real IndexedDB API sufficiently for our tests:
 *  - open() returns a request that resolves with a fake DB object.
 *  - transaction() returns a Transaction with an objectStore() method.
 *  - Store methods (get, put, delete) return Request objects.
 *  - All callbacks (onsuccess, onerror, oncomplete) are invoked asynchronously
 *    after handlers are attached, ensuring proper promise resolution order.
 */
function createIndexedDBMock({ openError = false, transactionError = false, requestError = false } = {}) {
  // Shared in‑memory map that survives multiple open() calls within a test.
  const sharedStore = new Map<string, any>();

  class Request {
    onsuccess: (() => void) | null = null;
    onerror: (() => void) | null = null;
    result: any;
    private succeed: boolean;
    constructor(succeed: boolean, value?: any) {
      this.succeed = succeed;
      this.result = value;
    }
    // Schedule callback after the current tick so handlers can be attached first.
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
    constructor(private tx: Transaction) {}
    get(key: string) {
      const req = new Request(true, sharedStore.has(key) ? sharedStore.get(key) : null);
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
      if (succeed) sharedStore.set(key, value);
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
      if (succeed) sharedStore.delete(key);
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
      // Attach a fake DB object to the request result.
      (req as any).result = {
        transaction: (_storeName: string, mode: string) => {
          const tx = new Transaction(mode);
          if (transactionError) {
            // Simulate immediate transaction error.
            setTimeout(() => tx.onerror?.(), 0);
          }
          const store = new Store(tx);
          // objectStore method returns the same store for any name.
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



describe("Household profile IndexedDB storage", () => {
  const validProfile: HouseholdProfile = {
    ventilationSchedule: [0, 12, 18],
    indoorPlants: 3,
    hasAirPurifier: true,
  };

  beforeEach(() => {
    // Reset mock before each test – fresh shared store.
    globalThis.indexedDB = createIndexedDBMock();
  });

  it("saves and loads a valid profile", async () => {
    await saveProfile(validProfile);
    const loaded = await loadProfile();
    expect(loaded).toEqual(validProfile);
  });

  it("returns null when no profile is stored", async () => {
    const loaded = await loadProfile();
    expect(loaded).toBeNull();
  });

  it("overwrites an existing profile", async () => {
    await saveProfile({ ventilationSchedule: [1], indoorPlants: 1 });
    await saveProfile(validProfile);
    const loaded = await loadProfile();
    expect(loaded).toEqual(validProfile);
  });

  it("clears a stored profile", async () => {
    await saveProfile(validProfile);
    await clearProfile();
    const loaded = await loadProfile();
    expect(loaded).toBeNull();
  });

  it("rejects invalid profile data before saving", async () => {
    // @ts-ignore – intentionally invalid
    const bad: any = { ventilationSchedule: [24] };
    await expect(saveProfile(bad)).rejects.toThrow();
  });

  it("propagates storage errors", async () => {
    globalThis.indexedDB = createIndexedDBMock({ requestError: true });
    await expect(saveProfile(validProfile)).rejects.toThrow();
    await expect(clearProfile()).rejects.toThrow();
  });
});
