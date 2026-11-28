/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/accessibility/navbar.test.ts
 */

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const navTestState = vi.hoisted(() => ({
  pathname: "/",
  harnessActive: false,
  slots: [] as unknown[],
  effects: [] as EffectSlot[],
  cursor: 0,
  pendingEffects: [] as Array<() => void>,
  dirty: false,
  renderCurrent: null as null | (() => void),
  reset() {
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
      if (!navTestState.harnessActive) {
        return actual.useState(initial);
      }
      const idx = navTestState.cursor++;
      if (!(idx in navTestState.slots)) {
        navTestState.slots[idx] =
          typeof initial === "function" ? (initial as () => S)() : initial;
      }
      const setState = (next: S | ((prev: S) => S)) => {
        const prev = navTestState.slots[idx] as S;
        const resolved =
          typeof next === "function" ? (next as (p: S) => S)(prev) : next;
        if (!Object.is(prev, resolved)) {
          navTestState.slots[idx] = resolved;
          navTestState.dirty = true;
          if (navTestState.renderCurrent) {
            navTestState.dirty = false;
            navTestState.renderCurrent();
            navTestState.flushEffects();
          }
        }
      };
      return [navTestState.slots[idx] as S, setState];
    },
    useRef<T>(initial: T) {
      if (!navTestState.harnessActive) {
        return actual.useRef(initial);
      }
      const idx = navTestState.cursor++;
      if (!(idx in navTestState.slots)) {
        navTestState.slots[idx] = { current: initial };
      }
      return navTestState.slots[idx] as { current: T };
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      if (!navTestState.harnessActive) {
        return actual.useEffect(effect, deps);
      }
      const idx = navTestState.cursor++;
      const prevSlot = navTestState.effects[idx];
      const changed =
        !prevSlot ||
        deps === undefined ||
        prevSlot.deps === undefined ||
        deps.length !== prevSlot.deps.length ||
        deps.some((d, i) => !Object.is(d, prevSlot.deps![i]));

      if (changed) {
        navTestState.pendingEffects.push(() => {
          prevSlot?.cleanup?.();
          const cleanup = effect();
          navTestState.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => navTestState.pathname,
}));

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
  useGemini: () => ({
    activeEnvironment: null,
    openDrawer: vi.fn(),
  }),
}));

import Navbar from "@/components/Navbar";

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

describe("Navbar accessibility", () => {
  afterEach(() => {
    navTestState.harnessActive = false;
    navTestState.reset();
    vi.unstubAllGlobals();
  });

  it("sets aria-current='page' exclusively on the active navigation link across routes", () => {
    const expectations: Array<{ pathname: string; expectedHref: string }> = [
      { pathname: "/", expectedHref: "/" },
      { pathname: "/dashboard", expectedHref: "/dashboard" },
      { pathname: "/knowledge", expectedHref: "/knowledge" },
      { pathname: "/knowledge/pm25-and-pm10", expectedHref: "/knowledge" },
      { pathname: "/assistant", expectedHref: "/assistant" },
    ];

    for (const { pathname, expectedHref } of expectations) {
      navTestState.harnessActive = false;
      navTestState.pathname = pathname;
      const html = renderToStaticMarkup(React.createElement(Navbar));

      const anchorRegex = /<a\b([^>]*)>/g;
      const currentHrefs: string[] = [];
      let match: RegExpExecArray | null;
      while ((match = anchorRegex.exec(html)) !== null) {
        const attrs = match[1] ?? "";
        if (attrs.includes('aria-current="page"')) {
          const hrefMatch = /href="([^"]+)"/.exec(attrs);
          if (hrefMatch?.[1]) currentHrefs.push(hrefMatch[1]);
        }
      }

      expect(currentHrefs).toEqual([expectedHref]);
    }
  });

  it("closes open mobile drawer on Escape, restores focus to toggle, and ignores Escape when closed or dialog is open", () => {
    const listeners = new Map<string, Set<(e: KeyboardEvent) => void>>();
    const focusMock = vi.fn();
    let dialogOpen = false;

    vi.stubGlobal("window", {
      addEventListener: vi.fn((type: string, cb: (e: KeyboardEvent) => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: (e: KeyboardEvent) => void) => {
        listeners.get(type)?.delete(cb);
      }),
    });

    vi.stubGlobal("document", {
      querySelector: vi.fn((sel: string) =>
        sel === '[role="dialog"]' && dialogOpen ? ({} as Element) : null
      ),
    });

    navTestState.reset();
    navTestState.harnessActive = true;
    navTestState.pathname = "/dashboard";

    let tree!: React.ReactNode;
    const renderNav = () => {
      navTestState.cursor = 0;
      tree = Navbar();
    };
    navTestState.renderCurrent = renderNav;
    renderNav();
    navTestState.flushEffects();

    // Closed initially: no keydown listener registered
    expect(listeners.get("keydown")?.size ?? 0).toBe(0);
    expect(findElements(tree, (el) => el.props.id === "mobile-navigation-menu")).toHaveLength(0);

    // Open mobile drawer via toggle button
    const toggleBtn = findElements(
      tree,
      (el) => el.type === "button" && el.props["aria-controls"] === "mobile-navigation-menu"
    )[0]!;
    expect(toggleBtn.props["aria-expanded"]).toBe(false);

    (toggleBtn.props.onClick as () => void)();

    // Simulate attached button ref for focus return check
    const menuRefSlot = navTestState.slots[1] as { current: { focus: () => void } | null };
    menuRefSlot.current = { focus: focusMock };

    expect(listeners.get("keydown")?.size).toBe(1);
    const mobileMenu = findElements(tree, (el) => el.props.id === "mobile-navigation-menu");
    expect(mobileMenu).toHaveLength(1);

    // Mobile drawer also marks active link with aria-current="page"
    const mobileLinks = findElements(mobileMenu[0]!, (el) => el.props["aria-current"] === "page");
    expect(mobileLinks).toHaveLength(1);
    expect(mobileLinks[0]!.props.href).toBe("/dashboard");

    const dispatchKey = (key: string, defaultPrevented = false) => {
      for (const cb of [...(listeners.get("keydown") ?? [])]) {
        cb({ key, defaultPrevented } as KeyboardEvent);
      }
    };

    // Non-Escape key keeps drawer open
    dispatchKey("Enter");
    expect(findElements(tree, (el) => el.props.id === "mobile-navigation-menu")).toHaveLength(1);

    // Escape when a dialog is open must not interfere or close drawer
    dialogOpen = true;
    dispatchKey("Escape");
    expect(findElements(tree, (el) => el.props.id === "mobile-navigation-menu")).toHaveLength(1);
    expect(focusMock).not.toHaveBeenCalled();

    // Already-prevented Escape is ignored
    dialogOpen = false;
    dispatchKey("Escape", true);
    expect(findElements(tree, (el) => el.props.id === "mobile-navigation-menu")).toHaveLength(1);

    // Valid Escape closes open drawer, cleans up listener, and returns focus to toggle button
    dispatchKey("Escape", false);
    expect(findElements(tree, (el) => el.props.id === "mobile-navigation-menu")).toHaveLength(0);
    expect(listeners.get("keydown")?.size ?? 0).toBe(0);
    expect(focusMock).toHaveBeenCalledTimes(1);
  });
});
