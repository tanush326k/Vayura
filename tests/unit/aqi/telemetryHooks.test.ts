import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type {
  LocationAirQualityPayload,
  LocationWeatherPayload,
  UnifiedForecastResponse,
} from "@/lib/data/types";

type HookSetter<S> = S | ((prev: S) => S);

interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const hookRuntime = vi.hoisted(() => {
  const state = {
    slots: [] as unknown[],
    effects: [] as EffectSlot[],
    cursor: 0,
    pendingEffects: [] as Array<() => void>,
    dirty: false,
    renderCurrent: null as null | (() => void),
  };

  return {
    state,
    reset() {
      for (const eff of state.effects) {
        eff?.cleanup?.();
      }
      state.slots = [];
      state.effects = [];
      state.cursor = 0;
      state.pendingEffects = [];
      state.dirty = false;
      state.renderCurrent = null;
    },
    flushPendingEffects() {
      let guard = 0;
      while (state.pendingEffects.length > 0 && guard < 10) {
        const batch = state.pendingEffects.splice(0);
        for (const run of batch) {
          run();
        }
        if (state.dirty && state.renderCurrent) {
          state.dirty = false;
          state.renderCurrent();
        }
        guard++;
      }
    },
  };
});

vi.mock("react", () => {
  const { state } = hookRuntime;

  return {
    useState<S>(initial: S | (() => S)): [S, (next: HookSetter<S>) => void] {
      const idx = state.cursor++;
      if (!(idx in state.slots)) {
        state.slots[idx] =
          typeof initial === "function" ? (initial as () => S)() : initial;
      }
      const setState = (next: HookSetter<S>) => {
        const prev = state.slots[idx] as S;
        const resolved =
          typeof next === "function" ? (next as (p: S) => S)(prev) : next;
        if (!Object.is(prev, resolved)) {
          state.slots[idx] = resolved;
          state.dirty = true;
          queueMicrotask(() => {
            if (state.dirty && state.renderCurrent) {
              state.dirty = false;
              state.renderCurrent();
              hookRuntime.flushPendingEffects();
            }
          });
        }
      };
      return [state.slots[idx] as S, setState];
    },

    useRef<T>(initial: T): { current: T } {
      const idx = state.cursor++;
      if (!(idx in state.slots)) {
        state.slots[idx] = { current: initial };
      }
      return state.slots[idx] as { current: T };
    },

    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const idx = state.cursor++;
      const prevSlot = state.effects[idx];
      const changed =
        !prevSlot ||
        deps === undefined ||
        prevSlot.deps === undefined ||
        deps.length !== prevSlot.deps.length ||
        deps.some((d, i) => !Object.is(d, prevSlot.deps![i]));

      if (changed) {
        state.pendingEffects.push(() => {
          prevSlot?.cleanup?.();
          const cleanup = effect();
          state.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

import { useAirQuality } from "@/lib/aqi/useAirQuality";
import { useWeather } from "@/lib/aqi/useWeather";
import { useForecast } from "@/lib/aqi/useForecast";

function mountHook<TProps, TResult>(
  hookFn: (props: TProps) => TResult,
  initialProps: NoInfer<TProps>
) {
  hookRuntime.reset();
  let currentProps = initialProps;
  let latest!: TResult;

  const renderOnce = () => {
    hookRuntime.state.cursor = 0;
    latest = hookFn(currentProps);
  };

  hookRuntime.state.renderCurrent = renderOnce;
  renderOnce();
  hookRuntime.flushPendingEffects();

  return {
    get current(): TResult {
      return latest;
    },
    rerender(nextProps: TProps) {
      currentProps = nextProps;
      renderOnce();
      hookRuntime.flushPendingEffects();
    },
    unmount() {
      hookRuntime.reset();
    },
  };
}

async function flushAsync() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
  }
}

function makeAirQualityPayload(lat: number, lon: number, aqi = 165): LocationAirQualityPayload {
  return {
    success: true,
    dataType: "ESTIMATED",
    provider: "Open-Meteo CAMS",
    model: "cams_global",
    coordinates: { latitude: lat, longitude: lon },
    retrievalTimestamp: "2026-11-26T10:00:00.000Z",
    current: {
      timestamp: "2026-11-26T10:00:00.000Z",
      usAqi: 130,
      europeanAqi: 55,
      uvIndex: 2.1,
      dust: 4.0,
      pollutants: { PM25: 78, PM10: 112 },
      units: { PM25: "ug/m3", PM10: "ug/m3" },
      dataType: "ESTIMATED",
    },
    aqi: {
      status: "SUCCESS",
      aqi,
      category: "Moderate",
      dominantPollutant: "PM25",
      dominantPollutants: ["PM25"],
      subIndices: {},
      availablePollutantsCount: 4,
      hasRequiredParticulate: true,
      meetsMinimumCriteria: true,
      hasFlaggedReadings: false,
      flaggedPollutants: [],
      dataType: "ESTIMATED",
      timestamp: "2026-11-26T10:00:00.000Z",
      message: "Calculated",
      calculationLog: [],
    },
    attribution: {
      name: "Open-Meteo",
      provider: "Open-Meteo",
    },
  };
}

function makeWeatherPayload(lat: number, lon: number, tempC = 24.5): LocationWeatherPayload {
  return {
    success: true,
    dataType: "ESTIMATED",
    provider: "Open-Meteo Weather",
    coordinates: { latitude: lat, longitude: lon },
    retrievalTimestamp: "2026-11-26T10:00:00.000Z",
    current: {
      timestamp: "2026-11-26T10:00:00.000Z",
      temperatureC: tempC,
      apparentTemperatureC: tempC,
      relativeHumidityPct: 52,
      windSpeedKmh: 9.2,
      windDirectionDeg: 180,
      surfacePressureHpa: 1012,
      cloudCoverPct: 20,
      visibilityMeters: 9500,
      boundaryLayerHeightM: 420,
      weatherCode: 1,
      weatherLabel: "Mainly Clear",
      dataType: "ESTIMATED",
    },
    hourly: [],
    attribution: {
      name: "Open-Meteo",
      provider: "Open-Meteo",
    },
  };
}

function makeForecastPayload(
  lat: number,
  lon: number,
  forecastDays = 2
): UnifiedForecastResponse & { success: boolean; error?: string } {
  return {
    success: true,
    provider: "Open-Meteo CAMS",
    model: "cams_global",
    coordinates: { latitude: lat, longitude: lon },
    retrievalTimestamp: "2026-11-26T10:00:00.000Z",
    dataType: "FORECAST",
    forecastDays,
    hourly: [
      {
        timestamp: "2026-11-26T11:00:00.000Z",
        pollutants: { PM25: 62 },
        units: { PM25: "ug/m3" },
        dataType: "FORECAST",
      },
    ],
    attribution: {
      name: "Open-Meteo",
      provider: "Open-Meteo",
    },
  };
}

describe("Environmental telemetry hooks", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T12:00:00.000Z"));
  });

  afterEach(() => {
    hookRuntime.reset();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("useAirQuality", () => {
    it("stays idle with null state when coords is null", () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } | null }) =>
          useAirQuality(coords),
        { coords: null }
      );

      expect(view.current).toEqual({
        data: null,
        loading: false,
        error: undefined,
      });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("enters loading state and fetches /api/air-quality with AbortSignal", async () => {
      const payload = makeAirQualityPayload(11.01, 77.01, 210);
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => payload,
      });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords, refreshToken }: { coords: { lat: number; lon: number } | null; refreshToken?: number }) =>
          useAirQuality(coords, refreshToken),
        { coords: { lat: 11.01, lon: 77.01 }, refreshToken: 0 }
      );

      expect(view.current.loading).toBe(true);
      expect(view.current.data).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/air-quality?lat=11.01&lon=77.01");
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).signal).toBeInstanceOf(AbortSignal);

      await flushAsync();
      expect(view.current).toEqual({
        data: payload,
        loading: false,
        error: undefined,
      });
    });

    it("uses session cache for matching coordinates and refreshes when refreshToken increments or TTL expires", async () => {
      const initial = makeAirQualityPayload(12.111, 78.222, 140);
      const refreshed = makeAirQualityPayload(12.111, 78.222, 175);
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => initial })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => refreshed });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords, refreshToken }: { coords: { lat: number; lon: number }; refreshToken: number }) =>
          useAirQuality(coords, refreshToken),
        { coords: { lat: 12.1111, lon: 78.2222 }, refreshToken: 0 }
      );
      await flushAsync();
      expect(view.current.data?.aqi.aqi).toBe(140);

      // Coordinates rounding to the same 3-decimal cache key should serve from cache
      view.rerender({ coords: { lat: 12.1114, lon: 78.2224 }, refreshToken: 0 });
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(view.current.loading).toBe(false);
      expect(view.current.data?.aqi.aqi).toBe(140);

      // Incrementing refreshToken bypasses cache and keeps prior data while loading
      view.rerender({ coords: { lat: 12.1114, lon: 78.2224 }, refreshToken: 1 });
      expect(view.current.loading).toBe(true);
      expect(view.current.data?.aqi.aqi).toBe(140);
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(view.current.data?.aqi.aqi).toBe(175);

      // After 3 minutes + 1ms TTL expiry, cache entry should no longer be used
      vi.advanceTimersByTime(180_001);
      const afterExpiry = makeAirQualityPayload(12.111, 78.222, 190);
      fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => afterExpiry });

      const remounted = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useAirQuality(coords, 0),
        { coords: { lat: 12.111, lon: 78.222 } }
      );
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(remounted.current.data?.aqi.aqi).toBe(190);
    });

    it("aborts in-flight request and ignores stale responses when coordinates change", async () => {
      let resolveFirst!: (val: unknown) => void;
      const signals: AbortSignal[] = [];
      const secondPayload = makeAirQualityPayload(14.5, 79.5, 88);

      const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        if (init?.signal) signals.push(init.signal);
        if (signals.length === 1) {
          return new Promise((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => secondPayload,
        });
      });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } | null }) => useAirQuality(coords),
        { coords: { lat: 13.5, lon: 78.5 } }
      );
      expect(signals[0]?.aborted).toBe(false);

      view.rerender({ coords: { lat: 14.5, lon: 79.5 } });
      expect(signals[0]?.aborted).toBe(true);
      expect(view.current.data).toBeNull();
      expect(view.current.loading).toBe(true);

      await flushAsync();
      expect(view.current.data?.aqi.aqi).toBe(88);

      // Late resolution of superseded request must not overwrite current state
      resolveFirst({
        ok: true,
        status: 200,
        json: async () => makeAirQualityPayload(13.5, 78.5, 399),
      });
      await flushAsync();
      expect(view.current.data?.aqi.aqi).toBe(88);
    });

    it("retries once after 450ms on transient 502 and recovers cleanly", async () => {
      const recovered = makeAirQualityPayload(15.2, 75.2, 112);
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({ success: false }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => recovered });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useAirQuality(coords),
        { coords: { lat: 15.2, lon: 75.2 } }
      );

      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(view.current.loading).toBe(true);

      await vi.advanceTimersByTimeAsync(450);
      await flushAsync();

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(view.current).toEqual({
        data: recovered,
        loading: false,
        error: undefined,
      });
    });

    it("surfaces normalized errors without caching failures and recovers on subsequent fetch", async () => {
      const fetchMock = vi
        .fn()
        .mockRejectedValueOnce(new Error("Failed to fetch"))
        .mockRejectedValueOnce(new Error("Failed to fetch"));
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords, refreshToken }: { coords: { lat: number; lon: number }; refreshToken: number }) =>
          useAirQuality(coords, refreshToken),
        { coords: { lat: 16.3, lon: 76.3 }, refreshToken: 0 }
      );

      await flushAsync();
      await vi.advanceTimersByTimeAsync(450);
      await flushAsync();

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(view.current.loading).toBe(false);
      expect(view.current.data).toBeNull();
      expect(view.current.error).toBe(
        "Network error while loading air quality data. Please try again."
      );

      // Recovery on next refresh
      const valid = makeAirQualityPayload(16.3, 76.3, 95);
      fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => valid });
      view.rerender({ coords: { lat: 16.3, lon: 76.3 }, refreshToken: 1 });
      await flushAsync();
      expect(view.current).toEqual({
        data: valid,
        loading: false,
        error: undefined,
      });
    });

    it("does not retry non-transient 400 API error and clears state when coords become null", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ success: false, error: "Invalid coordinates" }),
      });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } | null }) => useAirQuality(coords),
        { coords: { lat: 17.4, lon: 77.4 } }
      );
      await flushAsync();

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(view.current.error).toBe("Invalid coordinates");
      expect(view.current.data).toBeNull();

      view.rerender({ coords: null });
      expect(view.current).toEqual({
        data: null,
        loading: false,
        error: undefined,
      });
    });
  });

  describe("useWeather", () => {
    it("fetches /api/weather, caches results for 3 minutes, and handles refresh/errors", async () => {
      const first = makeWeatherPayload(18.1, 73.1, 29.2);
      const second = makeWeatherPayload(18.1, 73.1, 30.1);
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => first })
        .mockResolvedValueOnce({ ok: false, status: 504, json: async () => ({ success: false }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => second });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords, refreshToken }: { coords: { lat: number; lon: number } | null; refreshToken: number }) =>
          useWeather(coords, refreshToken),
        { coords: { lat: 18.1, lon: 73.1 }, refreshToken: 0 }
      );

      expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/weather?lat=18.1&lon=73.1");
      await flushAsync();
      expect(view.current).toEqual({
        data: first,
        loading: false,
        error: undefined,
      });

      // Remount with matching rounded coords hits cache
      const cachedView = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useWeather(coords, 0),
        { coords: { lat: 18.1002, lon: 73.1002 } }
      );
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(cachedView.current.data?.current.temperatureC).toBe(29.2);

      // Refresh triggers 504 -> 450ms single retry -> recovery
      const retryingView = mountHook(
        ({ coords, refreshToken }: { coords: { lat: number; lon: number }; refreshToken: number }) =>
          useWeather(coords, refreshToken),
        { coords: { lat: 18.1, lon: 73.1 }, refreshToken: 1 }
      );
      await flushAsync();
      await vi.advanceTimersByTimeAsync(450);
      await flushAsync();

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(retryingView.current.data?.current.temperatureC).toBe(30.1);
      expect(retryingView.current.error).toBeUndefined();
    });

    it("normalizes Failed to fetch error and resets on null coordinates", async () => {
      const fetchMock = vi
        .fn()
        .mockRejectedValueOnce(new Error("Failed to fetch"))
        .mockRejectedValueOnce(new Error("Failed to fetch"));
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } | null }) => useWeather(coords),
        { coords: { lat: 19.2, lon: 72.2 } }
      );

      await flushAsync();
      await vi.advanceTimersByTimeAsync(450);
      await flushAsync();

      expect(view.current.error).toBe("Weather context temporarily unavailable.");
      expect(view.current.loading).toBe(false);

      view.rerender({ coords: null });
      expect(view.current).toEqual({
        data: null,
        loading: false,
        error: undefined,
      });
    });
  });

  describe("useForecast", () => {
    it("fetches /api/forecast with days=2, strips success/error envelope, and caches for 5 minutes", async () => {
      const serverPayload = makeForecastPayload(20.5, 74.5, 2);
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => serverPayload,
      });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useForecast(coords),
        { coords: { lat: 20.5, lon: 74.5 } }
      );

      expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/forecast?lat=20.5&lon=74.5&days=2");
      await flushAsync();

      expect(view.current.loading).toBe(false);
      expect(view.current.error).toBeUndefined();
      expect(view.current.data).not.toBeNull();
      expect("success" in (view.current.data as unknown as Record<string, unknown>)).toBe(false);
      expect("error" in (view.current.data as unknown as Record<string, unknown>)).toBe(false);
      expect(view.current.data?.forecastDays).toBe(2);
      expect(view.current.data?.hourly).toHaveLength(1);

      // Still cached at 4 minutes (unlike 3-minute AQ/Weather TTL)
      vi.advanceTimersByTime(240_000);
      const cachedView = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useForecast(coords),
        { coords: { lat: 20.5, lon: 74.5 } }
      );
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(cachedView.current.data?.forecastDays).toBe(2);

      // Expires after passing 5 minutes total
      vi.advanceTimersByTime(60_001);
      const freshView = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } }) => useForecast(coords),
        { coords: { lat: 20.5, lon: 74.5 } }
      );
      await flushAsync();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(freshView.current.data?.forecastDays).toBe(2);
    });

    it("aborts superseded forecast requests, retries 502 once, and exposes API failure errors", async () => {
      const abortedSignals: AbortSignal[] = [];
      let resolveSlow!: (v: unknown) => void;

      const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        if (init?.signal) abortedSignals.push(init.signal);
        if (url.includes("lat=21.1")) {
          return new Promise((resolve) => {
            resolveSlow = resolve;
          });
        }
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({ success: false, error: "Forecast unavailable" }),
        });
      });
      vi.stubGlobal("fetch", fetchMock);

      const view = mountHook(
        ({ coords }: { coords: { lat: number; lon: number } | null }) => useForecast(coords),
        { coords: { lat: 21.1, lon: 75.1 } }
      );
      expect(abortedSignals[0]?.aborted).toBe(false);

      // Switching coordinates cancels first request
      view.rerender({ coords: { lat: 22.2, lon: 76.2 } });
      expect(abortedSignals[0]?.aborted).toBe(true);
      await flushAsync();
      expect(view.current.error).toBe("Forecast unavailable");
      expect(view.current.data).toBeNull();

      // Late settlement of cancelled request does not mutate error/state
      resolveSlow({
        ok: true,
        status: 200,
        json: async () => makeForecastPayload(21.1, 75.1, 2),
      });
      await flushAsync();
      expect(view.current.error).toBe("Forecast unavailable");

      // Transient 502 retry succeeds
      const recovered = makeForecastPayload(23.3, 77.3, 2);
      fetchMock
        .mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({ success: false }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => recovered });

      view.rerender({ coords: { lat: 23.3, lon: 77.3 } });
      await flushAsync();
      await vi.advanceTimersByTimeAsync(450);
      await flushAsync();

      expect(view.current.loading).toBe(false);
      expect(view.current.error).toBeUndefined();
      expect(view.current.data?.coordinates).toEqual({ latitude: 23.3, longitude: 77.3 });
    });
  });
});
