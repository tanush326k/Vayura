/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/accessibility/geminiDrawer.test.ts
 */

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConversationEntry } from "@/components/GeminiProvider";
import type { AskEnvironmentalContext } from "@/lib/gemini/askClient";

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const drawerTestState = vi.hoisted(() => ({
  harnessActive: false,
  slots: [] as unknown[],
  effects: [] as EffectSlot[],
  cursor: 0,
  pendingEffects: [] as Array<() => void>,
  dirty: false,
  renderCurrent: null as null | (() => void),
  gemini: {
    messages: [] as ConversationEntry[],
    loading: false,
    drawerOpen: false,
    includeLocationContext: true,
    enableGrounding: false,
    activeEnvironment: null as AskEnvironmentalContext | null,
    activeArticle: null as AskEnvironmentalContext["articleTopic"] | null,
    setActiveEnvironment: vi.fn(),
    setActiveArticle: vi.fn(),
    setIncludeLocationContext: vi.fn(),
    setEnableGrounding: vi.fn(),
    openDrawer: vi.fn(),
    closeDrawer: vi.fn(),
    sendMessage: vi.fn(async () => {}),
    retryLast: vi.fn(async () => {}),
    clearConversation: vi.fn(),
  },
  resetHarness() {
    for (const eff of this.effects) {
      eff?.cleanup?.();
    }
    this.slots = [];
    this.effects = [];
    this.cursor = 0;
    this.pendingEffects = [];
    this.dirty = false;
    this.renderCurrent = null;
  },
  resetGemini() {
    this.gemini.messages = [];
    this.gemini.loading = false;
    this.gemini.drawerOpen = false;
    this.gemini.includeLocationContext = true;
    this.gemini.enableGrounding = false;
    this.gemini.activeEnvironment = null;
    this.gemini.activeArticle = null;
    this.gemini.setActiveEnvironment = vi.fn();
    this.gemini.setActiveArticle = vi.fn();
    this.gemini.setIncludeLocationContext = vi.fn();
    this.gemini.setEnableGrounding = vi.fn();
    this.gemini.openDrawer = vi.fn();
    this.gemini.closeDrawer = vi.fn();
    this.gemini.sendMessage = vi.fn(async () => {});
    this.gemini.retryLast = vi.fn(async () => {});
    this.gemini.clearConversation = vi.fn();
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
      if (!drawerTestState.harnessActive) {
        return actual.useState(initial);
      }
      const idx = drawerTestState.cursor++;
      if (!(idx in drawerTestState.slots)) {
        drawerTestState.slots[idx] =
          typeof initial === "function" ? (initial as () => S)() : initial;
      }
      const setState = (next: S | ((prev: S) => S)) => {
        const prev = drawerTestState.slots[idx] as S;
        const resolved =
          typeof next === "function" ? (next as (p: S) => S)(prev) : next;
        if (!Object.is(prev, resolved)) {
          drawerTestState.slots[idx] = resolved;
          drawerTestState.dirty = true;
          if (drawerTestState.renderCurrent) {
            drawerTestState.dirty = false;
            drawerTestState.renderCurrent();
            drawerTestState.flushEffects();
          }
        }
      };
      return [drawerTestState.slots[idx] as S, setState];
    },
    useRef<T>(initial: T) {
      if (!drawerTestState.harnessActive) {
        return actual.useRef(initial);
      }
      const idx = drawerTestState.cursor++;
      if (!(idx in drawerTestState.slots)) {
        drawerTestState.slots[idx] = { current: initial };
      }
      return drawerTestState.slots[idx] as { current: T };
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      if (!drawerTestState.harnessActive) {
        return actual.useEffect(effect, deps);
      }
      const idx = drawerTestState.cursor++;
      const prevSlot = drawerTestState.effects[idx];
      const changed =
        !prevSlot ||
        deps === undefined ||
        prevSlot.deps === undefined ||
        deps.length !== prevSlot.deps.length ||
        deps.some((d, i) => !Object.is(d, prevSlot.deps![i]));

      if (changed) {
        drawerTestState.pendingEffects.push(() => {
          prevSlot?.cleanup?.();
          const cleanup = effect();
          drawerTestState.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("@/components/GeminiProvider", () => ({
  useGemini: () => drawerTestState.gemini,
}));

import GeminiDrawer from "@/components/GeminiDrawer";

function findElements(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean,
  found: Array<React.ReactElement<Record<string, unknown>>> = []
): Array<React.ReactElement<Record<string, unknown>>> {
  if (!node || typeof node !== "object") return found;
  if (Array.isArray(node)) {
    for (const child of node) findElements(child, predicate, found);
    return found;
  }
  if (React.isValidElement<Record<string, unknown>>(node)) {
    if (predicate(node)) found.push(node);
    const props = node.props;
    if (props && "children" in props) {
      findElements(props.children as React.ReactNode, predicate, found);
    }
  }
  return found;
}

describe("GeminiDrawer accessibility", () => {
  afterEach(() => {
    drawerTestState.harnessActive = false;
    drawerTestState.resetHarness();
    drawerTestState.resetGemini();
    vi.unstubAllGlobals();
  });

  it("exposes accessible dialog naming, control labels, and input association", () => {
    drawerTestState.gemini.drawerOpen = true;
    drawerTestState.gemini.includeLocationContext = true;
    drawerTestState.gemini.activeEnvironment = {
      locationName: "Bengaluru",
      estimatedAqi: 84,
    };
    drawerTestState.gemini.activeArticle = {
      slug: "pm25-and-pm10",
      title: "PM2.5 vs PM10",
      category: "Particulate Matter",
    };
    drawerTestState.gemini.messages = [
      {
        id: "u-1",
        role: "user",
        content: "Why does humidity worsen haze?",
        timestamp: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "a-1",
        role: "assistant",
        content: "Hygroscopic aerosols swell in humid air.",
        timestamp: "2026-01-01T00:00:01.000Z",
        isStreaming: false,
      },
    ];

    const html = renderToStaticMarkup(React.createElement(GeminiDrawer));

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="gemini-drawer-title"');
    expect(html).toContain('aria-describedby="gemini-drawer-subtitle"');
    expect(html).toContain('<h2 id="gemini-drawer-title"');
    expect(html).toContain("Vayura Gemini AI");
    expect(html).toContain('<p id="gemini-drawer-subtitle"');
    expect(html).not.toContain('aria-label="Vayura Gemini Environmental Assistant"');

    expect(html).toContain('aria-label="Open full AI studio"');
    expect(html).toContain('aria-label="Clear conversation"');
    expect(html).toContain('aria-label="Close assistant"');
    expect(html).toContain('aria-label="Clear article context"');
    expect(html).toContain('aria-label="Send question"');
    expect(html).toContain('aria-pressed="true"');

    expect(html).toContain('for="gemini-drawer-input"');
    expect(html).toContain('id="gemini-drawer-input"');
  });

  it("announces loading, suppresses streamed-token chatter, and announces completed replies and errors", () => {
    drawerTestState.gemini.drawerOpen = true;
    drawerTestState.gemini.loading = true;
    drawerTestState.gemini.messages = [
      {
        id: "u-1",
        role: "user",
        content: "Explain thermal inversion.",
        timestamp: "2026-01-01T00:00:00.000Z",
      },
    ];

    const waitingHtml = renderToStaticMarkup(React.createElement(GeminiDrawer));
    expect(waitingHtml).toContain('role="status"');
    expect(waitingHtml).toContain("Analyzing with Gemini AI");

    // During token streaming, the polite completion region stays silent.
    drawerTestState.gemini.messages.push({
      id: "a-1",
      role: "assistant",
      content: "Warm air above traps",
      timestamp: "2026-01-01T00:00:01.000Z",
      isStreaming: true,
    });
    const streamingHtml = renderToStaticMarkup(React.createElement(GeminiDrawer));
    expect(streamingHtml).toContain("Warm air above traps");
    expect(streamingHtml).not.toContain("Gemini AI response:");

    // Once streaming completes, the polite status region announces the full reply once.
    drawerTestState.gemini.loading = false;
    drawerTestState.gemini.messages[1] = {
      ...drawerTestState.gemini.messages[1]!,
      content: "Warm air above traps cooler surface air.",
      isStreaming: false,
    };
    const completedHtml = renderToStaticMarkup(React.createElement(GeminiDrawer));
    expect(completedHtml).toContain('aria-live="polite"');
    expect(completedHtml).toContain(
      "Gemini AI response: Warm air above traps cooler surface air."
    );

    // Error messages use role="alert" without populating the completion announcement.
    drawerTestState.gemini.messages.push({
      id: "e-1",
      role: "assistant",
      content: "Rate limit exceeded.",
      timestamp: "2026-01-01T00:00:02.000Z",
      isError: true,
    });
    const errorHtml = renderToStaticMarkup(React.createElement(GeminiDrawer));
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("Rate limit exceeded.");
    expect(errorHtml).not.toContain("Gemini AI response: Rate limit exceeded.");
  });

  it("moves focus into dialog on open, handles Escape, and restores opener focus when connected", () => {
    const keydownListeners = new Set<(e: KeyboardEvent) => void>();
    const openerFocusSpy = vi.fn();
    const opener = {
      isConnected: true,
      disabled: false,
      focus: openerFocusSpy,
    };

    const docStub = {
      activeElement: opener as unknown as Element,
      body: { nodeName: "BODY" } as unknown as Element,
    };

    vi.stubGlobal("window", {
      addEventListener: (type: string, fn: EventListenerOrEventListenerObject) => {
        if (type === "keydown" && typeof fn === "function") {
          keydownListeners.add(fn as (e: KeyboardEvent) => void);
        }
      },
      removeEventListener: (type: string, fn: EventListenerOrEventListenerObject) => {
        if (type === "keydown" && typeof fn === "function") {
          keydownListeners.delete(fn as (e: KeyboardEvent) => void);
        }
      },
    });
    vi.stubGlobal("document", docStub);

    drawerTestState.harnessActive = true;
    let tree: React.ReactNode = null;
    const render = () => {
      drawerTestState.cursor = 0;
      tree = GeminiDrawer();
    };
    drawerTestState.renderCurrent = render;

    // 1. Closed initially: no keydown listeners attached.
    drawerTestState.gemini.drawerOpen = false;
    render();
    drawerTestState.flushEffects();
    expect(tree).toBeNull();
    expect(keydownListeners.size).toBe(0);

    // 2. Open drawer: binds dialog ref, moves focus into dialog, registers Escape listener.
    drawerTestState.gemini.drawerOpen = true;
    render();
    const dialogEl = findElements(
      tree,
      (el) => el.props?.role === "dialog"
    )[0] as React.ReactElement<Record<string, unknown>> & {
      ref?: { current: unknown };
    };
    expect(dialogEl).toBeDefined();
    expect(dialogEl.props.tabIndex).toBe(-1);

    const dialogFocusSpy = vi.fn();
    const attachedRef = (dialogEl.props.ref ??
      (dialogEl as unknown as { ref?: { current: unknown } }).ref) as
      | { current: unknown }
      | undefined;
    expect(attachedRef).toBeDefined();
    attachedRef!.current = { focus: dialogFocusSpy };

    drawerTestState.flushEffects();
    expect(dialogFocusSpy).toHaveBeenCalledTimes(1);
    expect(dialogFocusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(keydownListeners.size).toBe(1);

    // 3. Re-rendering while open (e.g. streaming deltas) does not re-steal focus or lose opener.
    docStub.activeElement = { isConnected: true, focus: vi.fn() } as unknown as Element;
    drawerTestState.gemini.loading = true;
    drawerTestState.gemini.messages = [
      {
        id: "a-stream",
        role: "assistant",
        content: "Streaming...",
        timestamp: "2026-01-01T00:00:00.000Z",
        isStreaming: true,
      },
    ];
    render();
    drawerTestState.flushEffects();
    expect(dialogFocusSpy).toHaveBeenCalledTimes(1);

    // 4. Non-Escape or defaultPrevented Escape does not close drawer.
    for (const listener of keydownListeners) {
      listener({ key: "Enter", defaultPrevented: false, preventDefault: vi.fn() } as unknown as KeyboardEvent);
      listener({ key: "Escape", defaultPrevented: true, preventDefault: vi.fn() } as unknown as KeyboardEvent);
    }
    expect(drawerTestState.gemini.closeDrawer).not.toHaveBeenCalled();

    // 5. Valid Escape closes drawer and calls preventDefault.
    const preventDefaultSpy = vi.fn();
    for (const listener of keydownListeners) {
      listener({
        key: "Escape",
        defaultPrevented: false,
        preventDefault: preventDefaultSpy,
      } as unknown as KeyboardEvent);
    }
    expect(preventDefaultSpy).toHaveBeenCalledTimes(1);
    expect(drawerTestState.gemini.closeDrawer).toHaveBeenCalledTimes(1);

    // 6. Close drawer: restores focus to opener and unregisters keydown listener.
    drawerTestState.gemini.drawerOpen = false;
    render();
    drawerTestState.flushEffects();
    expect(openerFocusSpy).toHaveBeenCalledTimes(1);
    expect(keydownListeners.size).toBe(0);

    // 7. Re-open with disconnected opener: does not call focus on stale element when closed.
    const disconnectedOpenerFocusSpy = vi.fn();
    const disconnectedOpener = {
      isConnected: true,
      disabled: false,
      focus: disconnectedOpenerFocusSpy,
    };
    docStub.activeElement = disconnectedOpener as unknown as Element;
    drawerTestState.gemini.drawerOpen = true;
    render();
    drawerTestState.flushEffects();
    disconnectedOpener.isConnected = false;

    drawerTestState.gemini.drawerOpen = false;
    render();
    drawerTestState.flushEffects();
    expect(disconnectedOpenerFocusSpy).not.toHaveBeenCalled();
  });
});
