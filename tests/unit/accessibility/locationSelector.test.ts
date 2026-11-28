/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/accessibility/locationSelector.test.ts
 */

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseLocationFromSearchParams } from "@/lib/data/locationParams";

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const locTestState = vi.hoisted(() => ({
  harnessActive: false,
  searchParams: new URLSearchParams(),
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
      if (!locTestState.harnessActive) {
        return actual.useState(initial);
      }
      const idx = locTestState.cursor++;
      if (!(idx in locTestState.slots)) {
        locTestState.slots[idx] =
          typeof initial === "function" ? (initial as () => S)() : initial;
      }
      const setState = (next: S | ((prev: S) => S)) => {
        const prev = locTestState.slots[idx] as S;
        const resolved =
          typeof next === "function" ? (next as (p: S) => S)(prev) : next;
        if (!Object.is(prev, resolved)) {
          locTestState.slots[idx] = resolved;
          locTestState.dirty = true;
          if (locTestState.renderCurrent) {
            locTestState.dirty = false;
            locTestState.renderCurrent();
            locTestState.flushEffects();
          }
        }
      };
      return [locTestState.slots[idx] as S, setState];
    },
    useRef<T>(initial: T) {
      if (!locTestState.harnessActive) {
        return actual.useRef(initial);
      }
      const idx = locTestState.cursor++;
      if (!(idx in locTestState.slots)) {
        locTestState.slots[idx] = { current: initial };
      }
      return locTestState.slots[idx] as { current: T };
    },
    useCallback<T extends (...args: never[]) => unknown>(fn: T) {
      return fn;
    },
    useMemo<T>(fn: () => T) {
      return fn();
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      if (!locTestState.harnessActive) {
        return actual.useEffect(effect, deps);
      }
      const idx = locTestState.cursor++;
      const prevSlot = locTestState.effects[idx];
      const changed =
        !prevSlot ||
        deps === undefined ||
        prevSlot.deps === undefined ||
        deps.length !== prevSlot.deps.length ||
        deps.some((d, i) => !Object.is(d, prevSlot.deps![i]));

      if (changed) {
        locTestState.pendingEffects.push(() => {
          prevSlot?.cleanup?.();
          const cleanup = effect();
          locTestState.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useSearchParams: () => locTestState.searchParams,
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

import DashboardPage from "@/app/dashboard/page";
import { GeminiProvider } from "@/components/GeminiProvider";
import LocationSelector, { type SelectedLocation } from "@/components/LocationSelector";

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

describe("parseLocationFromSearchParams", () => {
  it("parses valid URL coordinates and trims name with fallback", () => {
    expect(
      parseLocationFromSearchParams(new URLSearchParams("lat=17.38504&lon=78.48668&name=%20Hyderabad%20"))
    ).toEqual({
      lat: 17.385,
      lon: 78.4867,
      name: "Hyderabad",
      region: "17.39° N, 78.49° E",
      source: "preset",
    });

    expect(
      parseLocationFromSearchParams(new URLSearchParams("lat=-90&lon=180"))
    ).toEqual({
      lat: -90,
      lon: 180,
      name: "Selected City",
      region: "-90.00° N, 180.00° E",
      source: "preset",
    });
  });

  it("rejects missing, empty, non-numeric, non-finite, and out-of-range coordinates", () => {
    expect(parseLocationFromSearchParams(null)).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams())).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=28.6"))).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=%20&lon=77"))).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=17.3abc&lon=78.4"))).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=Infinity&lon=78.4"))).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=90.1&lon=78.4"))).toBeNull();
    expect(parseLocationFromSearchParams(new URLSearchParams("lat=17.3&lon=-180.1"))).toBeNull();
  });
});

describe("LocationSelector initialization, GPS precedence, and accessibility", () => {
  afterEach(() => {
    locTestState.harnessActive = false;
    locTestState.reset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("skips localStorage and mount GPS auto-detection when a URL location is already selected", async () => {
    const permissionsQuery = vi.fn(async () => ({ state: "granted" }));
    const getCurrentPosition = vi.fn();
    const storageGetItem = vi.fn(() =>
      JSON.stringify({ lat: 19.076, lon: 72.8777, name: "Mumbai", source: "preset" })
    );

    vi.stubGlobal("window", {
      localStorage: { getItem: storageGetItem, setItem: vi.fn() },
    });
    vi.stubGlobal("navigator", {
      permissions: { query: permissionsQuery },
      geolocation: { getCurrentPosition },
    });

    const urlLocation: SelectedLocation = {
      lat: 17.385,
      lon: 78.4867,
      name: "Hyderabad",
      region: "17.39° N, 78.49° E",
      source: "preset",
    };
    const onLocationChange = vi.fn();

    locTestState.harnessActive = true;
    const render = () => {
      locTestState.cursor = 0;
      LocationSelector({ selectedLocation: urlLocation, onLocationChange });
    };
    locTestState.renderCurrent = render;
    render();
    locTestState.flushEffects();
    await Promise.resolve();

    expect(onLocationChange).not.toHaveBeenCalled();
    expect(storageGetItem).not.toHaveBeenCalled();
    expect(permissionsQuery).not.toHaveBeenCalled();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("loads localStorage/default and preserves user-initiated GPS and preset selection when no URL location is present", async () => {
    const permissionsQuery = vi.fn(async () => ({ state: "granted" }));
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: { latitude: 12.9716, longitude: 77.5946 },
      } as GeolocationPosition);
    });
    const setItem = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { getItem: vi.fn(() => null), setItem },
    });
    vi.stubGlobal("navigator", {
      permissions: { query: permissionsQuery },
      geolocation: { getCurrentPosition },
    });

    let activeLoc: SelectedLocation | null = null;
    const onLocationChange = vi.fn((loc: SelectedLocation) => {
      activeLoc = loc;
    });

    locTestState.harnessActive = true;
    let tree: React.ReactNode = null;
    const render = () => {
      locTestState.cursor = 0;
      tree = LocationSelector({ selectedLocation: activeLoc, onLocationChange });
    };
    locTestState.renderCurrent = render;

    render();
    locTestState.flushEffects();
    await Promise.resolve();

    expect(permissionsQuery).toHaveBeenCalledTimes(1);
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(onLocationChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Current Location", source: "gps" })
    );

    // User clicks a preset and then explicitly triggers "Use My GPS"
    const mumbaiBtn = findElements(
      tree,
      (el) =>
        el.type === "button" &&
        typeof el.props?.onClick === "function" &&
        JSON.stringify(el.props.children).includes("Mumbai")
    )[0]!;
    (mumbaiBtn.props.onClick as () => void)();
    expect(onLocationChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Mumbai", source: "preset" })
    );

    const gpsBtn = findElements(
      tree,
      (el) =>
        el.type === "button" &&
        JSON.stringify(el.props.children).includes("Use My GPS")
    )[0]!;
    (gpsBtn.props.onClick as () => void)();
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(onLocationChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Current Location", source: "gps" })
    );
  });

  it("exposes accessible search label, aria-expanded toggles, no autoFocus, and status/alert announcements", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: vi.fn(() => null), setItem: vi.fn() },
    });

    locTestState.harnessActive = true;
    let tree = null as React.ReactElement | null;
    const render = () => {
      locTestState.cursor = 0;
      tree = LocationSelector({
        selectedLocation: {
          lat: 28.6139,
          lon: 77.209,
          name: "New Delhi",
          source: "default",
        },
        onLocationChange: vi.fn(),
      }) as React.ReactElement;
    };
    locTestState.renderCurrent = render;
    render();
    locTestState.flushEffects();

    const searchBtn = () =>
      findElements(
        tree,
        (el) =>
          el.type === "button" &&
          JSON.stringify(el.props.children).includes("Search City")
      )[0]!;
    const coordsBtn = () =>
      findElements(
        tree,
        (el) =>
          el.type === "button" &&
          JSON.stringify(el.props.children).includes("Coordinates")
      )[0]!;

    // Closed by default
    expect(searchBtn().props["aria-expanded"]).toBe(false);
    expect(searchBtn().props["aria-controls"]).toBe("city-search-panel");
    expect(coordsBtn().props["aria-expanded"]).toBe(false);
    expect(coordsBtn().props["aria-controls"]).toBe("custom-coords-panel");

    // Open search panel: verifies visible label association and absence of autoFocus
    (searchBtn().props.onClick as () => void)();
    expect(searchBtn().props["aria-expanded"]).toBe(true);
    const searchPanelHtml = renderToStaticMarkup(tree as React.ReactElement);
    expect(searchPanelHtml).toContain('for="city-search-input"');
    expect(searchPanelHtml).toContain('id="city-search-input"');
    expect(searchPanelHtml).not.toContain("autofocus");

    // Open coordinates panel and trigger invalid coordinate error alert
    (coordsBtn().props.onClick as () => void)();
    expect(coordsBtn().props["aria-expanded"]).toBe(true);
    const latInput = findElements(
      tree,
      (el) => el.type === "input" && el.props.id === "coord-lat"
    )[0]!;
    const lonInput = findElements(
      tree,
      (el) => el.type === "input" && el.props.id === "coord-lon"
    )[0]!;
    (latInput.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "95" },
    });
    (lonInput.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "77" },
    });

    const coordForm = findElements(
      tree,
      (el) => el.type === "form" && el.props.id === "custom-coords-panel"
    )[0]!;
    (coordForm.props.onSubmit as (e: { preventDefault: () => void }) => void)({
      preventDefault: vi.fn(),
    });

    const alertHtml = renderToStaticMarkup(tree as React.ReactElement);
    expect(alertHtml).toContain('role="alert"');
    expect(alertHtml).toContain("Latitude must be between -90 and 90.");

    // Trigger GPS unavailability status note when navigator.geolocation is absent
    vi.stubGlobal("navigator", {});
    const gpsBtn = findElements(
      tree,
      (el) =>
        el.type === "button" &&
        JSON.stringify(el.props.children).includes("Use My GPS")
    )[0]!;
    (gpsBtn.props.onClick as () => void)();
    const statusHtml = renderToStaticMarkup(tree as React.ReactElement);
    expect(statusHtml).toContain('role="status"');
    expect(statusHtml).toContain("Browser geolocation is unavailable");
  });

  it("initializes DashboardPage synchronously from explicit URL searchParams before effects run", () => {
    locTestState.searchParams = new URLSearchParams("lat=17.385&lon=78.4867&name=Hyderabad");
    const html = renderToStaticMarkup(
      React.createElement(GeminiProvider, null, React.createElement(DashboardPage))
    );
    expect(html).toContain("Environmental Observatory Dashboard — Hyderabad");
    expect(html).toContain(">Hyderabad</h2>");
    locTestState.searchParams = new URLSearchParams();
  });

  it("announces search loading, empty results, and geocode failures with status and alert roles", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal("window", {
        localStorage: { getItem: vi.fn(() => null), setItem: vi.fn() },
      });

      let resolveFetch!: (val: unknown) => void;
      const fetchMock = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveFetch = resolve;
          })
      );
      vi.stubGlobal("fetch", fetchMock);

      locTestState.harnessActive = true;
      let tree = null as React.ReactElement | null;
      const render = () => {
        locTestState.cursor = 0;
        tree = LocationSelector({
          selectedLocation: {
            lat: 28.6139,
            lon: 77.209,
            name: "New Delhi",
            source: "default",
          },
          onLocationChange: vi.fn(),
        }) as React.ReactElement;
      };
      locTestState.renderCurrent = render;
      render();
      locTestState.flushEffects();

      const searchBtn = findElements(
        tree,
        (el) =>
          el.type === "button" &&
          JSON.stringify(el.props.children).includes("Search City")
      )[0]!;
      (searchBtn.props.onClick as () => void)();

      const searchInput = findElements(
        tree,
        (el) => el.type === "input" && el.props.id === "city-search-input"
      )[0]!;
      (searchInput.props.onChange as (e: { target: { value: string } }) => void)({
        target: { value: "Kochi" },
      });

      vi.advanceTimersByTime(260);
      const loadingHtml = renderToStaticMarkup(tree as React.ReactElement);
      expect(loadingHtml).toContain('role="status"');
      expect(loadingHtml).toContain("Searching locations…");

      resolveFetch({
        json: async () => ({ success: true, results: [] }),
      });
      for (let i = 0; i < 6; i++) await Promise.resolve();

      const emptyHtml = renderToStaticMarkup(tree as React.ReactElement);
      expect(emptyHtml).toContain('role="status"');
      expect(emptyHtml).toContain("No matching cities found for");

      // Trigger API failure alert
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({
          json: async () => ({ success: false, error: "Location search rate limit reached." }),
        }))
      );
      const searchInput2 = findElements(
        tree,
        (el) => el.type === "input" && el.props.id === "city-search-input"
      )[0]!;
      (searchInput2.props.onChange as (e: { target: { value: string } }) => void)({
        target: { value: "Indore" },
      });
      await vi.advanceTimersByTimeAsync(260);
      for (let i = 0; i < 6; i++) await Promise.resolve();

      const errHtml = renderToStaticMarkup(tree as React.ReactElement);
      expect(errHtml).toContain('role="alert"');
      expect(errHtml).toContain("Location search rate limit reached.");
    } finally {
      vi.useRealTimers();
    }
  });
});
