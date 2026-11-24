import { describe, expect, it } from "vitest";
import {
  calculateCPCBAQI,
  calculateSubIndex,
  getCategoryFromAQI,
} from "@/lib/aqi/cpcb";
import { NormalizedPollutantReading } from "@/lib/aqi/types";

describe("CPCB Sub-Index Calculation Engine", () => {
  describe("Official CPCB Reference Calculations", () => {
    // Official Example 1 from CPCB 2014 Guidelines: PM2.5 = 15 µg/m³ => Sub-Index = 25
    it("matches official CPCB Example 1: PM2.5 = 15 µg/m³ -> 25 (Good)", () => {
      const res = calculateSubIndex("PM25", 15);
      expect(res).not.toBeNull();
      expect(res?.subIndex).toBe(25);
      expect(res?.category).toBe("Good");
      expect(res?.isClamped).toBe(false);
      expect(res?.qualityStatus).toBe("VALID");
    });

    // Official Example 2 from CPCB 2014 Guidelines: PM2.5 = 45 µg/m³ => Sub-Index = 75
    it("matches official CPCB Example 2: PM2.5 = 45 µg/m³ -> 75 (Satisfactory)", () => {
      const res = calculateSubIndex("PM25", 45);
      expect(res).not.toBeNull();
      expect(res?.subIndex).toBe(75);
      expect(res?.category).toBe("Satisfactory");
    });

    it("calculates exact PM2.5 sub-indices across all category midpoints", () => {
      // Moderate (61-90): (200-101)/(90-61)*(75-61) + 101 = 99/29 * 14 + 101 = 47.79 + 101 = 148.79 => 149
      const mod = calculateSubIndex("PM25", 75);
      expect(mod?.category).toBe("Moderate");
      expect(mod?.subIndex).toBe(149);

      // Poor (91-120): (300-201)/(120-91)*(105-91) + 201 = 99/29 * 14 + 201 = 248.79 => 249
      const poor = calculateSubIndex("PM25", 105);
      expect(poor?.category).toBe("Poor");
      expect(poor?.subIndex).toBe(249);

      // Very Poor (121-250): (400-301)/(250-121)*(185-121) + 301 = 99/129 * 64 + 301 = 49.11 + 301 = 350.11 => 350
      const vp = calculateSubIndex("PM25", 185);
      expect(vp?.category).toBe("Very Poor");
      expect(vp?.subIndex).toBe(350);

      // Severe (251-350): (500-401)/(350-251)*(300-251) + 401 = 99/99 * 49 + 401 = 450
      const severe = calculateSubIndex("PM25", 300);
      expect(severe?.category).toBe("Severe");
      expect(severe?.subIndex).toBe(450);
    });

    it("calculates PM10 sub-indices accurately", () => {
      expect(calculateSubIndex("PM10", 25)?.subIndex).toBe(25); // Good
      expect(calculateSubIndex("PM10", 75)?.subIndex).toBe(75); // Satisfactory
      expect(calculateSubIndex("PM10", 175)?.subIndex).toBe(150); // Moderate
      expect(calculateSubIndex("PM10", 300)?.subIndex).toBe(250); // Poor
      expect(calculateSubIndex("PM10", 390)?.subIndex).toBe(350); // Very Poor
      expect(calculateSubIndex("PM10", 465)?.subIndex).toBe(450); // Severe
    });

    it("calculates CO sub-indices in mg/m³ accurately", () => {
      expect(calculateSubIndex("CO", 0.5)?.subIndex).toBe(25); // Good
      expect(calculateSubIndex("CO", 1.55)?.subIndex).toBe(76); // Satisfactory
      expect(calculateSubIndex("CO", 6.05)?.subIndex).toBe(151); // Moderate (150.5 rounds to 151)
      expect(calculateSubIndex("CO", 13.55)?.subIndex).toBe(251); // Poor (250.5 rounds to 251)
      expect(calculateSubIndex("CO", 25.55)?.subIndex).toBe(351); // Very Poor (350.5 rounds to 351)
      expect(calculateSubIndex("CO", 42.05)?.subIndex).toBe(451); // Severe
    });

    it("calculates NO2 sub-indices accurately", () => {
      expect(calculateSubIndex("NO2", 20)?.subIndex).toBe(25);
      expect(calculateSubIndex("NO2", 60)?.subIndex).toBe(75);
      expect(calculateSubIndex("NO2", 130)?.subIndex).toBe(150);
      expect(calculateSubIndex("NO2", 230)?.subIndex).toBe(250);
      expect(calculateSubIndex("NO2", 340)?.subIndex).toBe(350);
      expect(calculateSubIndex("NO2", 500)?.subIndex).toBe(450);
    });

    it("calculates SO2, O3, NH3, and Pb sub-indices accurately", () => {
      expect(calculateSubIndex("SO2", 20)?.subIndex).toBe(25);
      expect(calculateSubIndex("O3", 25)?.subIndex).toBe(25);
      expect(calculateSubIndex("NH3", 100)?.subIndex).toBe(25);
      expect(calculateSubIndex("PB", 0.25)?.subIndex).toBe(25);
    });
  });

  describe("Boundary & Clamping Behavior", () => {
    it("returns sub-index 0 for concentration 0", () => {
      expect(calculateSubIndex("PM25", 0)?.subIndex).toBe(0);
      expect(calculateSubIndex("CO", 0)?.subIndex).toBe(0);
    });

    it("clamps sub-index to 500 when concentration exceeds Severe range", () => {
      const clamped = calculateSubIndex("PM25", 600);
      expect(clamped).not.toBeNull();
      expect(clamped?.subIndex).toBe(500);
      expect(clamped?.category).toBe("Severe");
      expect(clamped?.isClamped).toBe(true);
    });

    it("returns null for invalid concentrations (negative, NaN, Infinity)", () => {
      expect(calculateSubIndex("PM25", -10)).toBeNull();
      expect(calculateSubIndex("PM25", NaN)).toBeNull();
      expect(calculateSubIndex("PM25", Infinity)).toBeNull();
      // @ts-expect-error test invalid string
      expect(calculateSubIndex("PM25", "invalid")).toBeNull();
    });
  });

  describe("Category from AQI", () => {
    it("maps every AQI bracket to the official category", () => {
      expect(getCategoryFromAQI(0).category).toBe("Good");
      expect(getCategoryFromAQI(50).category).toBe("Good");
      expect(getCategoryFromAQI(51).category).toBe("Satisfactory");
      expect(getCategoryFromAQI(100).category).toBe("Satisfactory");
      expect(getCategoryFromAQI(101).category).toBe("Moderate");
      expect(getCategoryFromAQI(200).category).toBe("Moderate");
      expect(getCategoryFromAQI(201).category).toBe("Poor");
      expect(getCategoryFromAQI(300).category).toBe("Poor");
      expect(getCategoryFromAQI(301).category).toBe("Very Poor");
      expect(getCategoryFromAQI(400).category).toBe("Very Poor");
      expect(getCategoryFromAQI(401).category).toBe("Severe");
      expect(getCategoryFromAQI(500).category).toBe("Severe");
    });
  });
});

describe("Overall CPCB NAQI Calculation Engine", () => {
  const createReading = (
    pollutant: "PM25" | "PM10" | "NO2" | "SO2" | "CO" | "O3" | "NH3" | "PB",
    concentration: number,
    durationHours = 24,
    qualityStatus: "VALID" | "PLAUSIBLE_SEVERE" | "SUSPICIOUS_EXTREME" = "VALID"
  ): NormalizedPollutantReading => ({
    pollutant,
    concentration,
    standardUnit: pollutant === "CO" ? "mg/m3" : "ug/m3",
    averagingPeriodHours: pollutant === "CO" || pollutant === "O3" ? 8 : 24,
    dataAvailabilityHours: durationHours,
    isDataAvailabilityValid: durationHours >= 16, // CPCB requires >= 16h for all pollutants
    qualityStatus,
    isExtremeValue: qualityStatus !== "VALID",
    qualityNotes: qualityStatus === "SUSPICIOUS_EXTREME" ? "Flagged for quality review" : undefined,
    rawInput: { concentration, unit: pollutant === "CO" ? "mg/m3" : "ug/m3" },
  });

  it("calculates overall AQI as max(subIndices) when criteria are met", () => {
    const readings: NormalizedPollutantReading[] = [
      createReading("PM25", 45), // Sub-Index 75 (Satisfactory)
      createReading("PM10", 175), // Sub-Index 150 (Moderate)
      createReading("NO2", 20), // Sub-Index 25 (Good)
    ];

    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("SUCCESS");
    expect(result.aqi).toBe(150); // max(75, 150, 25) = 150
    expect(result.category).toBe("Moderate");
    expect(result.dominantPollutant).toBe("PM10");
    expect(result.dominantPollutants).toEqual(["PM10"]);
    expect(result.meetsMinimumCriteria).toBe(true);
    expect(result.hasFlaggedReadings).toBe(false);
  });

  it("identifies tied dominant pollutants when two pollutants share highest sub-index", () => {
    const readings: NormalizedPollutantReading[] = [
      createReading("PM25", 15), // Sub-Index 25
      createReading("PM10", 25), // Sub-Index 25
      createReading("NO2", 20), // Sub-Index 25
    ];

    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("SUCCESS");
    expect(result.aqi).toBe(25);
    expect(result.category).toBe("Good");
    expect(result.dominantPollutants).toEqual(["PM25", "PM10", "NO2"]);
  });

  it("enforces Mandatory Particulate Matter: rejects AQI if neither PM2.5 nor PM10 present", () => {
    // 3 gaseous pollutants, no particulate matter
    const readings: NormalizedPollutantReading[] = [
      createReading("NO2", 60), // Sub-Index 75
      createReading("SO2", 60), // Sub-Index 75
      createReading("CO", 1.55), // Sub-Index 76
    ];

    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("MISSING_PARTICULATE");
    expect(result.aqi).toBeNull();
    expect(result.hasRequiredParticulate).toBe(false);
    expect(result.meetsMinimumCriteria).toBe(false);
    // Sub-indices are still computed and provided for transparency
    expect(result.subIndices.NO2?.subIndex).toBe(75);
    expect(result.subIndices.CO?.subIndex).toBe(76);

    // Also test missing PM with < 3 pollutants
    const fewerReadings: NormalizedPollutantReading[] = [
      createReading("NO2", 60),
      createReading("SO2", 60),
    ];
    const fewerResult = calculateCPCBAQI(fewerReadings);
    expect(fewerResult.status).toBe("MISSING_PARTICULATE");
    expect(fewerResult.message).toContain("minimum 3 pollutants");
  });

  it("enforces Minimum 3 Pollutants Rule: rejects AQI if only 1 or 2 pollutants available", () => {
    // Only PM2.5 and PM10 (2 pollutants)
    const readings: NormalizedPollutantReading[] = [
      createReading("PM25", 105), // Sub-Index 249
      createReading("PM10", 175), // Sub-Index 150
    ];

    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("INSUFFICIENT_POLLUTANTS");
    expect(result.aqi).toBeNull();
    expect(result.availablePollutantsCount).toBe(2);
    expect(result.hasRequiredParticulate).toBe(true);
    expect(result.meetsMinimumCriteria).toBe(false);
    expect(result.subIndices.PM25?.subIndex).toBe(249);
  });

  it("enforces CPCB 16-hour minimum data availability rule for all pollutants", () => {
    // CPCB requirement: A minimum of 16 hours of data is necessary for calculating sub-index
    const readings: NormalizedPollutantReading[] = [
      createReading("PM25", 45, 24), // 24h -> Valid
      createReading("PM10", 175, 24), // 24h -> Valid
      createReading("CO", 2.0, 12), // 12h collected (< 16h requirement) -> Invalid!
    ];

    const result = calculateCPCBAQI(readings);
    // Because CO had < 16h, it was dropped, leaving only 2 valid pollutants
    expect(result.status).toBe("INSUFFICIENT_DATA_AVAILABILITY");
    expect(result.aqi).toBeNull();
    expect(result.availablePollutantsCount).toBe(2);
  });

  it("rejects missing or incompatible averaging-period metadata", () => {
    const missingPeriod = {
      ...createReading("PM25", 45),
      averagingPeriodHours: null,
    };
    const result = calculateCPCBAQI([
      missingPeriod,
      createReading("PM10", 175),
      createReading("NO2", 20),
    ]);

    expect(result.status).toBe("INSUFFICIENT_MEASUREMENT_METADATA");
    expect(result.aqi).toBeNull();
    expect(result.subIndices.PM25).toBeUndefined();
    expect(result.subIndices.PM10).toBeDefined();

    const incompatiblePeriod = {
      ...createReading("PM25", 45),
      averagingPeriodHours: 8,
    };
    const incompatibleResult = calculateCPCBAQI([
      incompatiblePeriod,
      createReading("PM10", 175),
      createReading("NO2", 20),
    ]);
    expect(incompatibleResult.status).toBe("INSUFFICIENT_MEASUREMENT_METADATA");
    expect(incompatibleResult.subIndices.PM25).toBeUndefined();
  });

  it("rejects missing data-availability metadata", () => {
    const missingAvailability = {
      ...createReading("PM25", 45),
      dataAvailabilityHours: null,
      isDataAvailabilityValid: false,
    };
    const result = calculateCPCBAQI([
      missingAvailability,
      createReading("PM10", 175),
      createReading("NO2", 20),
    ]);

    expect(result.status).toBe("INSUFFICIENT_DATA_AVAILABILITY");
    expect(result.aqi).toBeNull();
    expect(result.subIndices.PM25).toBeUndefined();
  });

  it("applies the CPCB ozone averaging-period exception", () => {
    const atThreshold = calculateCPCBAQI([
      createReading("PM25", 45),
      createReading("NO2", 20),
      createReading("O3", 200),
    ]);
    expect(atThreshold.status).toBe("SUCCESS");
    expect(atThreshold.subIndices.O3).toBeDefined();

    const aboveThresholdOneHour = calculateCPCBAQI([
      createReading("PM25", 45),
      createReading("NO2", 20),
      { ...createReading("O3", 201), averagingPeriodHours: 1 },
    ]);
    expect(aboveThresholdOneHour.status).toBe("SUCCESS");
    expect(aboveThresholdOneHour.subIndices.O3).toBeDefined();

    const aboveThresholdEightHours = calculateCPCBAQI([
      createReading("PM25", 45),
      createReading("NO2", 20),
      createReading("O3", 201),
    ]);
    expect(aboveThresholdEightHours.status).toBe("INSUFFICIENT_MEASUREMENT_METADATA");
    expect(aboveThresholdEightHours.subIndices.O3).toBeUndefined();
  });

  it("does not report particulate matter as missing when supplied PM is rejected for metadata", () => {
    const result = calculateCPCBAQI([
      { ...createReading("PM25", 45), averagingPeriodHours: null },
      createReading("NO2", 20),
      createReading("SO2", 20),
    ]);

    expect(result.status).toBe("INSUFFICIENT_MEASUREMENT_METADATA");
    expect(result.hasRequiredParticulate).toBe(false);
    expect(result.aqi).toBeNull();
  });

  it("handles extreme readings with traceability flags rather than dropping them", () => {
    const readings: NormalizedPollutantReading[] = [
      createReading("PM25", 5200, 24, "SUSPICIOUS_EXTREME"), // Extreme reading flagged
      createReading("PM10", 600, 24, "PLAUSIBLE_SEVERE"),
      createReading("NO2", 100, 24, "VALID"),
    ];

    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("SUCCESS");
    expect(result.aqi).toBe(500); // Clamped to 500 Severe
    expect(result.hasFlaggedReadings).toBe(true);
    expect(result.flaggedPollutants).toContain("PM25");
    expect(result.message).toContain("flagged as extreme for quality review");
  });

  it("handles unknown pollutants and invalid concentration readings gracefully", () => {
    const readings: NormalizedPollutantReading[] = [
      // @ts-expect-error test unknown pollutant
      { pollutant: "UNKNOWN", concentration: 50, isDataAvailabilityValid: true },
      createReading("PM25", -10), // invalid negative concentration
      createReading("PM25", 45),
      createReading("PM10", 75),
      createReading("NO2", 30),
    ];
    const result = calculateCPCBAQI(readings);
    expect(result.status).toBe("SUCCESS");
    expect(result.availablePollutantsCount).toBe(3);
  });

  it("returns INVALID_INPUT when empty readings array is passed", () => {
    const result = calculateCPCBAQI([]);
    expect(result.status).toBe("INVALID_INPUT");
    expect(result.aqi).toBeNull();
    expect(result.meetsMinimumCriteria).toBe(false);
  });
});
