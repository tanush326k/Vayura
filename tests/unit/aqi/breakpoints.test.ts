import { describe, expect, it } from "vitest";
import {
  CPCB_BREAKPOINTS,
  findBreakpointRange,
} from "@/lib/aqi/breakpoints";
import { PollutantCode } from "@/lib/aqi/types";

describe("CPCB Breakpoints Table", () => {
  const allPollutants: PollutantCode[] = [
    "PM25",
    "PM10",
    "NO2",
    "SO2",
    "CO",
    "O3",
    "NH3",
    "PB",
  ];

  it("defines exactly 6 categories for every pollutant", () => {
    for (const pollutant of allPollutants) {
      const ranges = CPCB_BREAKPOINTS[pollutant];
      expect(ranges).toHaveLength(6);
      expect(ranges.map((r) => r.category)).toEqual([
        "Good",
        "Satisfactory",
        "Moderate",
        "Poor",
        "Very Poor",
        "Severe",
      ]);
    }
  });

  it("has monotonically increasing AQI index bounds (0 to 500)", () => {
    for (const pollutant of allPollutants) {
      const ranges = CPCB_BREAKPOINTS[pollutant];
      expect(ranges[0]!.indexLow).toBe(0);
      expect(ranges[0]!.indexHigh).toBe(50);
      expect(ranges[1]!.indexLow).toBe(51);
      expect(ranges[1]!.indexHigh).toBe(100);
      expect(ranges[2]!.indexLow).toBe(101);
      expect(ranges[2]!.indexHigh).toBe(200);
      expect(ranges[3]!.indexLow).toBe(201);
      expect(ranges[3]!.indexHigh).toBe(300);
      expect(ranges[4]!.indexLow).toBe(301);
      expect(ranges[4]!.indexHigh).toBe(400);
      expect(ranges[5]!.indexLow).toBe(401);
      expect(ranges[5]!.indexHigh).toBe(500);
    }
  });

  it("correctly identifies PM2.5 breakpoint ranges across all 6 tiers", () => {
    // Good (0-30)
    expect(findBreakpointRange("PM25", 0)?.range.category).toBe("Good");
    expect(findBreakpointRange("PM25", 15)?.range.category).toBe("Good");
    expect(findBreakpointRange("PM25", 30)?.range.category).toBe("Good");

    // Satisfactory (31-60)
    expect(findBreakpointRange("PM25", 31)?.range.category).toBe("Satisfactory");
    expect(findBreakpointRange("PM25", 60)?.range.category).toBe("Satisfactory");

    // Moderate (61-90)
    expect(findBreakpointRange("PM25", 61)?.range.category).toBe("Moderate");
    expect(findBreakpointRange("PM25", 90)?.range.category).toBe("Moderate");

    // Poor (91-120)
    expect(findBreakpointRange("PM25", 91)?.range.category).toBe("Poor");
    expect(findBreakpointRange("PM25", 120)?.range.category).toBe("Poor");

    // Very Poor (121-250)
    expect(findBreakpointRange("PM25", 121)?.range.category).toBe("Very Poor");
    expect(findBreakpointRange("PM25", 250)?.range.category).toBe("Very Poor");

    // Severe (251-350)
    expect(findBreakpointRange("PM25", 251)?.range.category).toBe("Severe");
    expect(findBreakpointRange("PM25", 350)?.range.category).toBe("Severe");
  });

  it("handles fractional boundary concentrations in discrete gaps", () => {
    // 30.4 µg/m³ is closer to 30 (Good)
    const mid1 = findBreakpointRange("PM25", 30.4);
    expect(mid1?.range.category).toBe("Good");

    // 30.8 µg/m³ is closer to 31 (Satisfactory)
    const mid2 = findBreakpointRange("PM25", 30.8);
    expect(mid2?.range.category).toBe("Satisfactory");
  });

  it("flags concentrations exceeding maximum breakpoint as above range", () => {
    const res = findBreakpointRange("PM25", 400);
    expect(res).not.toBeNull();
    expect(res?.range.category).toBe("Severe");
    expect(res?.isAboveMaxRange).toBe(true);
  });

  it("returns null for negative or non-finite inputs", () => {
    expect(findBreakpointRange("PM25", -5)).toBeNull();
    expect(findBreakpointRange("PM25", NaN)).toBeNull();
    expect(findBreakpointRange("PM25", Infinity)).toBeNull();
    // @ts-expect-error test unknown pollutant
    expect(findBreakpointRange("UNKNOWN", 50)).toBeNull();
  });
});
