import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HouseholdProfile } from "@/lib/household/types";
import type { OutdoorContextInput, PlanClientResult } from "@/lib/gemini/planClient";

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const testHarness = vi.hoisted(() => ({
  active: false,
  slots: [] as unknown[],
  effects: [] as EffectSlot[],
  cursor: 0,
  effectCursor: 0,
  pendingEffects: [] as Array<() => void>,
  dirty: false,
  renderCurrent: null as null | (() => void),
  storageMocks: {
    loadConsent: vi.fn<() => Promise<boolean | null>>(async () => null),
    saveConsent: vi.fn<(val: boolean) => Promise<void>>(async () => {}),
    clearConsent: vi.fn<() => Promise<void>>(async () => {}),
    loadProfile: vi.fn<() => Promise<HouseholdProfile | null>>(async () => null),
    saveProfile: vi.fn<(p: HouseholdProfile) => Promise<void>>(async () => {}),
  },
  planMocks: {
    requestHouseholdPlan: vi.fn<() => Promise<PlanClientResult>>(async () => ({
      success: true,
      isFallback: false,
      aiConfigured: true,
      plan: {
        recommendations: [
          {
            action: "Run HEPA purifier overnight",
            description: "Close windows after sunset and run recirculation overnight.",
            confidence: "high",
          },
        ],
        notes: "Conditions remain elevated.",
      },
    })),
  },
  openDrawer: vi.fn(),
  reset() {
    for (const eff of this.effects) {
      eff?.cleanup?.();
    }
    this.active = false;
    this.slots = [];
    this.effects = [];
    this.cursor = 0;
    this.effectCursor = 0;
    this.pendingEffects = [];
    this.dirty = false;
    this.renderCurrent = null;
  },
  flushEffects() {
    let guard = 0;
    while (this.pendingEffects.length > 0 && guard < 10) {
      const batch = this.pendingEffects.splice(0);
      for (const run of batch) run();
      if (this.dirty && this.renderCurrent) {
        this.dirty = false;
        this.renderCurrent();
      }
      guard++;
    }
  },
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState<S>(initial: S | (() => S)) {
      if (!testHarness.active) {
        return actual.useState(initial);
      }
      const idx = testHarness.cursor++;
      if (!(idx in testHarness.slots)) {
        testHarness.slots[idx] =
          typeof initial === "function" ? (initial as () => S)() : initial;
      }
      const setState = (next: S | ((prev: S) => S)) => {
        const prev = testHarness.slots[idx] as S;
        const resolved =
          typeof next === "function" ? (next as (p: S) => S)(prev) : next;
        if (!Object.is(prev, resolved)) {
          testHarness.slots[idx] = resolved;
          testHarness.dirty = true;
          if (testHarness.renderCurrent) {
            testHarness.dirty = false;
            testHarness.renderCurrent();
            testHarness.flushEffects();
          }
        }
      };
      return [testHarness.slots[idx] as S, setState];
    },
    useRef<T>(initial: T) {
      if (!testHarness.active) {
        return actual.useRef(initial);
      }
      const idx = testHarness.cursor++;
      if (!(idx in testHarness.slots)) {
        testHarness.slots[idx] = { current: initial };
      }
      return testHarness.slots[idx] as { current: T };
    },
    useCallback<T extends (...args: never[]) => unknown>(fn: T) {
      if (!testHarness.active) {
        return actual.useCallback(fn, []);
      }
      return fn;
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      if (!testHarness.active) {
        return actual.useEffect(effect, deps);
      }
      const idx = testHarness.effectCursor++;
      const prevSlot = testHarness.effects[idx];
      const changed =
        !prevSlot ||
        deps === undefined ||
        prevSlot.deps === undefined ||
        deps.length !== prevSlot.deps.length ||
        deps.some((d, i) => !Object.is(d, prevSlot.deps![i]));

      if (changed) {
        testHarness.pendingEffects.push(() => {
          prevSlot?.cleanup?.();
          const cleanup = effect();
          testHarness.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

vi.mock("@/lib/consent/storage", () => testHarness.storageMocks);
vi.mock("@/lib/household/storage", () => ({
  loadProfile: testHarness.storageMocks.loadProfile,
  saveProfile: testHarness.storageMocks.saveProfile,
}));
vi.mock("@/lib/gemini/planClient", async () => {
  const actual = await vi.importActual<typeof import("@/lib/gemini/planClient")>(
    "@/lib/gemini/planClient"
  );
  return {
    ...actual,
    requestHouseholdPlan: testHarness.planMocks.requestHouseholdPlan,
  };
});
vi.mock("@/components/GeminiProvider", () => ({
  useGemini: () => ({ openDrawer: testHarness.openDrawer }),
}));

import HouseholdAdvisory from "@/components/HouseholdAdvisory";
import HouseholdProfileForm from "@/components/household/HouseholdProfileForm";
import HouseholdPlanResults, {
  buildRationaleText,
  priorityLabel,
} from "@/components/household/HouseholdPlanResults";
import HouseholdConsentModal from "@/components/household/HouseholdConsentModal";

const BASE_PROFILE: HouseholdProfile = {
  ventilationSchedule: [13, 14, 15],
  indoorPlants: 2,
  hasAirPurifier: false,
  homeType: "apartment",
  purifierCount: 0,
  purifierUsage: "none",
  windowAccess: "cross_ventilation",
  cookingMethod: "lpg_with_chimney",
  routine: "mixed",
  outdoorActivityPref: "morning",
  hasChildren: false,
  hasOlderAdults: false,
  respiratorySensitivity: false,
  hasPets: false,
};

const OUTDOOR_CONTEXT: OutdoorContextInput = {
  locationName: "New Delhi",
  estimatedAqi: 248,
  aqiCategory: "Poor",
  dominantPollutant: "PM25",
  temperatureC: 19.4,
  humidityPct: 62,
};

function expandElementTree(node: React.ReactNode): React.ReactNode {
  if (Array.isArray(node)) {
    return node.map((n, i) => expandElementTree(n) ?? n ?? i);
  }
  if (!React.isValidElement(node)) {
    return node;
  }
  const el = node as React.ReactElement<{ children?: React.ReactNode }>;
  if (typeof el.type === "function") {
    const fn = el.type as (p: unknown) => React.ReactNode;
    return expandElementTree(fn(el.props));
  }
  if (el.props?.children !== undefined) {
    return React.cloneElement(el, undefined, expandElementTree(el.props.children));
  }
  return el;
}

function collectText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return collectText(node.props.children);
  }
  return "";
}

function findElements(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean,
  acc: React.ReactElement<Record<string, unknown>>[] = []
): React.ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) {
    for (const child of node) findElements(child, predicate, acc);
    return acc;
  }
  if (!React.isValidElement<Record<string, unknown>>(node)) return acc;
  if (predicate(node)) acc.push(node);
  if (node.props?.children !== undefined) {
    findElements(node.props.children as React.ReactNode, predicate, acc);
  }
  return acc;
}

function installWindowDocumentHarness() {
  const listeners = new Map<string, Set<(e: unknown) => void>>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevDocument = (globalThis as { document?: unknown }).document;
  const prevFetch = globalThis.fetch;

  const openerFocus = vi.fn();
  const openerEl = {
    isConnected: true,
    disabled: false,
    focus: openerFocus,
  };
  const dialogFocus = vi.fn();

  (globalThis as { window: unknown }).window = {
    addEventListener: (ev: string, fn: (e: unknown) => void) => {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev)!.add(fn);
    },
    removeEventListener: (ev: string, fn: (e: unknown) => void) => {
      listeners.get(ev)?.delete(fn);
    },
  };
  (globalThis as { document: unknown }).document = {
    activeElement: openerEl,
    body: {},
  };

  return {
    openerFocus,
    openerEl,
    dialogFocus,
    dispatchKey(key: string) {
      let defaultPrevented = false;
      const evt = {
        key,
        get defaultPrevented() {
          return defaultPrevented;
        },
        preventDefault: () => {
          defaultPrevented = true;
        },
      };
      for (const fn of listeners.get("keydown") ?? []) {
        fn(evt);
      }
      return { defaultPrevented };
    },
    cleanup() {
      (globalThis as { window?: unknown }).window = prevWindow;
      (globalThis as { document?: unknown }).document = prevDocument;
      globalThis.fetch = prevFetch;
    },
  };
}

let envCleanup: (() => void) | null = null;

afterEach(() => {
  testHarness.reset();
  vi.clearAllMocks();
  envCleanup?.();
  envCleanup = null;
});

describe("HouseholdProfileForm", () => {
  it("renders accessible tablist and active tabpanel semantics for each customization tab", () => {
    const homeHtml = renderToStaticMarkup(
      React.createElement(HouseholdProfileForm, {
        profile: BASE_PROFILE,
        settingsTab: "home",
        onSettingsTabChange: vi.fn(),
        onUpdateProfile: vi.fn(),
        onToggleHour: vi.fn(),
      })
    );
    expect(homeHtml).toContain('role="tablist"');
    expect(homeHtml).toContain('id="household-tab-home"');
    expect(homeHtml).toContain('aria-selected="true"');
    expect(homeHtml).toContain('id="household-panel-home"');
    expect(homeHtml).toContain('role="tabpanel"');

    const filtrationHtml = renderToStaticMarkup(
      React.createElement(HouseholdProfileForm, {
        profile: BASE_PROFILE,
        settingsTab: "filtration",
        onSettingsTabChange: vi.fn(),
        onUpdateProfile: vi.fn(),
        onToggleHour: vi.fn(),
      })
    );
    expect(filtrationHtml).toContain('id="household-panel-filtration"');
    expect(filtrationHtml).toContain("disabled");

    const routineHtml = renderToStaticMarkup(
      React.createElement(HouseholdProfileForm, {
        profile: { ...BASE_PROFILE, hasChildren: true },
        settingsTab: "routine",
        onSettingsTabChange: vi.fn(),
        onUpdateProfile: vi.fn(),
        onToggleHour: vi.fn(),
      })
    );
    expect(routineHtml).toContain('id="household-panel-routine"');
    expect(routineHtml).toContain('aria-pressed="true"');
    expect(routineHtml).toContain("Children at Home");
  });
});

describe("HouseholdPlanResults & helpers", () => {
  it("maps confidence tiers to user-friendly labels and synthesizes household-grounded rationale", () => {
    expect(priorityLabel("high").text).toBe("High Priority");
    expect(priorityLabel("medium").text).toBe("Recommended");
    expect(priorityLabel("low").text).toBe("Daily Practice");

    const rationale = buildRationaleText(
      "Seal cross windows",
      {
        ...BASE_PROFILE,
        hasAirPurifier: true,
        purifierCount: 2,
        purifierUsage: "continuous",
        hasChildren: true,
      },
      OUTDOOR_CONTEXT
    );
    expect(rationale).toContain("New Delhi");
    expect(rationale).toContain("Model".replace("Model", "modeled AQI 248"));
    expect(rationale).toContain("2 HEPA unit(s)");
    expect(rationale).toContain("children, older adults, or air-sensitive members");
  });

  it("renders live Gemini and baseline fallback cards with checklist and rationale states", () => {
    const liveHtml = renderToStaticMarkup(
      React.createElement(HouseholdPlanResults, {
        planResult: {
          isFallback: false,
          aiConfigured: true,
          plan: {
            recommendations: [
              {
                action: "Close street-side windows",
                description: "Keep polluted afternoon air outdoors.",
                confidence: "high",
              },
            ],
            notes: "Review hourly trends before airing rooms.",
          },
        },
        profile: BASE_PROFILE,
        outdoorContext: OUTDOOR_CONTEXT,
        completedIndices: [0],
        expandedWhy: 0,
        onToggleActionDone: vi.fn(),
        onToggleWhy: vi.fn(),
        onAdaptWithGemini: vi.fn(),
      })
    );
    expect(liveHtml).toContain("Generated Live by Gemini AI");
    expect(liveHtml).toContain("Completed");
    expect(liveHtml).toContain('aria-expanded="true"');
    expect(liveHtml).toContain("Review hourly trends before airing rooms.");

    const fallbackHtml = renderToStaticMarkup(
      React.createElement(HouseholdPlanResults, {
        planResult: {
          isFallback: true,
          aiConfigured: false,
          plan: {
            recommendations: [
              {
                action: "Check outdoor air quality",
                description: "Confirm levels first.",
                confidence: "low",
              },
            ],
            notes: "Raw fallback note",
          },
        },
        profile: BASE_PROFILE,
        completedIndices: [],
        expandedWhy: null,
        onToggleActionDone: vi.fn(),
        onToggleWhy: vi.fn(),
        onAdaptWithGemini: vi.fn(),
      })
    );
    expect(fallbackHtml).toContain("Baseline Fallback · Gemini Key Unconfigured");
    expect(fallbackHtml).toContain("Standard Baseline Guidance");
    expect(fallbackHtml).toContain("Daily Practice");
  });
});

describe("HouseholdConsentModal accessibility", () => {
  it("renders nothing when closed and exposes modal semantics, Escape close, and focus restoration when open", () => {
    expect(
      renderToStaticMarkup(
        React.createElement(HouseholdConsentModal, {
          open: false,
          onAllow: vi.fn(),
          onClose: vi.fn(),
        })
      )
    ).toBe("");

    const html = renderToStaticMarkup(
      React.createElement(HouseholdConsentModal, {
        open: true,
        onAllow: vi.fn(),
        onClose: vi.fn(),
      })
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="household-consent-title"');
    expect(html).toContain('aria-describedby="household-consent-description"');
    expect(html).toContain('aria-hidden="true"');

    const dom = installWindowDocumentHarness();
    envCleanup = dom.cleanup;

    const onClose = vi.fn();
    let isOpen = true;
    let isSubmitting = false;

    testHarness.active = true;
    let latestTree: React.ReactNode = null;
    const render = () => {
      testHarness.cursor = 0;
      testHarness.effectCursor = 0;
      latestTree = HouseholdConsentModal({
        open: isOpen,
        submitting: isSubmitting,
        onAllow: vi.fn(),
        onClose,
      });
    };
    testHarness.renderCurrent = render;
    render();

    const refSlot = testHarness.slots[0] as { current: unknown };
    refSlot.current = { focus: dom.dialogFocus };
    testHarness.flushEffects();

    expect(dom.dialogFocus).toHaveBeenCalledTimes(1);

    // Escape should be ignored while submitting
    isSubmitting = true;
    render();
    testHarness.flushEffects();
    dom.dispatchKey("Escape");
    expect(onClose).not.toHaveBeenCalled();

    // Escape calls onClose when idle
    isSubmitting = false;
    render();
    testHarness.flushEffects();
    const keyResult = dom.dispatchKey("Escape");
    expect(keyResult.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Closing restores focus to opener
    isOpen = false;
    render();
    testHarness.flushEffects();
    expect(latestTree).toBeNull();
    expect(dom.openerFocus).toHaveBeenCalledTimes(1);
  });
});

describe("HouseholdAdvisory consent & planning orchestration", () => {
  it("prompts for consent before calling /api/gemini/plan when IndexedDB consent is absent, then registers cookie and generates plan", async () => {
    const dom = installWindowDocumentHarness();
    envCleanup = dom.cleanup;

    globalThis.fetch = vi.fn(async () => ({ ok: true }) as Response);
    testHarness.storageMocks.loadConsent.mockResolvedValue(null);

    testHarness.active = true;
    let tree: React.ReactNode = null;
    const render = () => {
      testHarness.cursor = 0;
      testHarness.effectCursor = 0;
      tree = expandElementTree(HouseholdAdvisory({ outdoorContext: OUTDOOR_CONTEXT }));
    };
    testHarness.renderCurrent = render;

    render();
    testHarness.flushEffects();
    await new Promise((r) => setTimeout(r, 10));

    const generateBtn = findElements(
      tree,
      (el) => el.type === "button" && collectText(el).includes("Generate Gemini Plan")
    )[0];
    expect(generateBtn).toBeDefined();

    await (generateBtn!.props.onClick as () => Promise<void>)();
    expect(testHarness.planMocks.requestHouseholdPlan).not.toHaveBeenCalled();
    expect(findElements(tree, (el) => el.props.role === "dialog")).toHaveLength(1);

    const allowBtn = findElements(
      tree,
      (el) => el.type === "button" && collectText(el).includes("Allow & Generate")
    )[0];
    await (allowBtn!.props.onClick as () => Promise<void>)();

    await vi.waitFor(() => {
      expect(testHarness.planMocks.requestHouseholdPlan).toHaveBeenCalledTimes(1);
    });
    expect(testHarness.storageMocks.saveConsent).toHaveBeenCalledWith(true);
    expect(globalThis.fetch).toHaveBeenCalledWith("/api/consent/register", {
      method: "POST",
      credentials: "include",
    });
    expect(findElements(tree, (el) => el.props.role === "dialog")).toHaveLength(0);
    expect(collectText(tree)).toContain("Run HEPA purifier overnight");
  });

  it("avoids redundant modal when IndexedDB consent exists and falls back to modal + clears stale local consent if server returns CONSENT_REQUIRED", async () => {
    const dom = installWindowDocumentHarness();
    envCleanup = dom.cleanup;

    testHarness.storageMocks.loadConsent.mockResolvedValue(true);
    testHarness.planMocks.requestHouseholdPlan.mockResolvedValueOnce({
      success: false,
      errorType: "CONSENT_REQUIRED",
      message: "Consent required.",
    });

    testHarness.active = true;
    let tree: React.ReactNode = null;
    const render = () => {
      testHarness.cursor = 0;
      testHarness.effectCursor = 0;
      tree = expandElementTree(HouseholdAdvisory({ outdoorContext: OUTDOOR_CONTEXT }));
    };
    testHarness.renderCurrent = render;

    render();
    testHarness.flushEffects();
    await new Promise((r) => setTimeout(r, 10));

    const generateBtn = findElements(
      tree,
      (el) => el.type === "button" && collectText(el).includes("Generate Gemini Plan")
    )[0];

    await (generateBtn!.props.onClick as () => Promise<void>)();

    // Attempted server endpoint directly with existing HttpOnly cookie, then recovered cleanly on 403
    expect(testHarness.planMocks.requestHouseholdPlan).toHaveBeenCalledTimes(1);
    expect(testHarness.storageMocks.clearConsent).toHaveBeenCalledTimes(1);
    expect(findElements(tree, (el) => el.props.role === "dialog")).toHaveLength(1);
  });
});
