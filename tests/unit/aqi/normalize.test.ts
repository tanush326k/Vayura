import { describe, expect, it } from "vitest";
import {
  canonicalizePollutantCode,
  canonicalizeUnit,
  convertToStandardUnit,
  normalizeMeasurement,
  normalizeMeasurements,
  normalizeOpenWeatherMap,
  validateTraceability,
} from "@/lib/aqi/normalize";

describe("Environmental Unit Normalization Engine", () => {
  describe("Pollutant and Unit Canonicalization", () => {
    it("canonicalizes various pollutant string representations", () => {
      // @ts-expect-error test non-string
      expect(canonicalizePollutantCode(null)).toBeNull();
      // @ts-expect-error test number
      expect(canonicalizePollutantCode(123)).toBeNull();
      expect(canonicalizePollutantCode("PM2.5")).toBe("PM25");
      expect(canonicalizePollutantCode("pm25")).toBe("PM25");
      expect(canonicalizePollutantCode("pm_2_5")).toBe("PM25");
      expect(canonicalizePollutantCode("PM10")).toBe("PM10");
      expect(canonicalizePollutantCode("no2")).toBe("NO2");
      expect(canonicalizePollutantCode("so2")).toBe("SO2");
      expect(canonicalizePollutantCode("co")).toBe("CO");
      expect(canonicalizePollutantCode("OZONE")).toBe("O3");
      expect(canonicalizePollutantCode("nh3")).toBe("NH3");
      expect(canonicalizePollutantCode("lead")).toBe("PB");
      expect(canonicalizePollutantCode("unknown")).toBeNull();
    });

    it("canonicalizes various unit representations", () => {
      // @ts-expect-error test non-string
      expect(canonicalizeUnit(null)).toBeNull();
      // @ts-expect-error test number
      expect(canonicalizeUnit(123)).toBeNull();
      expect(canonicalizeUnit("ug/m3")).toBe("ug/m3");
      expect(canonicalizeUnit("µg/m³")).toBe("ug/m3");
      expect(canonicalizeUnit("ug/m^3")).toBe("ug/m3");
      expect(canonicalizeUnit("mg/m3")).toBe("mg/m3");
      expect(canonicalizeUnit("mg/m³")).toBe("mg/m3");
      expect(canonicalizeUnit("ppm")).toBe("ppm");
      expect(canonicalizeUnit("ppb")).toBe("ppb");
      expect(canonicalizeUnit("invalid")).toBeNull();
    });
  });

  describe("Carbon Monoxide (CO) Unit Conversion", () => {
    it("converts CO from µg/m³ to mg/m³ by dividing by 1000", () => {
      // 1000 µg/m³ = 1.0 mg/m³
      const res1 = convertToStandardUnit("CO", 1000, "ug/m3");
      expect(res1).not.toBeNull();
      expect(res1?.concentration).toBe(1.0);
      expect(res1?.standardUnit).toBe("mg/m3");

      // 1200 µg/m³ = 1.2 mg/m³
      const res2 = convertToStandardUnit("CO", 1200, "ug/m3");
      expect(res2?.concentration).toBe(1.2);

      // 15500 µg/m³ = 15.5 mg/m³
      const res3 = convertToStandardUnit("CO", 15500, "ug/m3");
      expect(res3?.concentration).toBe(15.5);
    });

    it("preserves CO when already in mg/m³", () => {
      const res = convertToStandardUnit("CO", 2.5, "mg/m3");
      expect(res?.concentration).toBe(2.5);
      expect(res?.standardUnit).toBe("mg/m3");
    });

    it("converts CO from ppm to mg/m³ using molecular weight (28.01 g/mol)", () => {
      // 1 ppm CO = 1 * (28.01 / 24.45) = 1.1456 mg/m³
      const res = convertToStandardUnit("CO", 1.0, "ppm");
      expect(res).not.toBeNull();
      expect(res?.concentration).toBeCloseTo(1.1456, 3);
      expect(res?.standardUnit).toBe("mg/m3");

      // 1000 ppb CO = 1 ppm CO = 1.1456 mg/m³
      const ppbRes = convertToStandardUnit("CO", 1000, "ppb");
      expect(ppbRes).not.toBeNull();
      expect(ppbRes?.concentration).toBeCloseTo(1.1456, 3);
      expect(ppbRes?.standardUnit).toBe("mg/m3");
    });
  });

  describe("Gaseous & Particulate Conversions", () => {
    it("converts NO2 from ppm and ppb to µg/m³", () => {
      // 0.1 ppm NO2 = 0.1 * (46.01 / 24.45) * 1000 = 188.18 µg/m³
      const ppmRes = convertToStandardUnit("NO2", 0.1, "ppm");
      expect(ppmRes?.concentration).toBeCloseTo(188.18, 1);
      expect(ppmRes?.standardUnit).toBe("ug/m3");

      // 100 ppb NO2 = 188.18 µg/m³
      const ppbRes = convertToStandardUnit("NO2", 100, "ppb");
      expect(ppbRes?.concentration).toBeCloseTo(188.18, 1);

      // SO2 from ppm (MW = 64.06)
      const so2Ppm = convertToStandardUnit("SO2", 0.05, "ppm");
      expect(so2Ppm?.concentration).toBeCloseTo(131.0, 1);

      // O3 from ppb (MW = 48.0)
      const o3Ppb = convertToStandardUnit("O3", 50, "ppb");
      expect(o3Ppb?.concentration).toBeCloseTo(98.16, 1);

      // NH3 from ppm (MW = 17.03)
      const nh3Ppm = convertToStandardUnit("NH3", 0.5, "ppm");
      expect(nh3Ppm?.concentration).toBeCloseTo(348.26, 1);

      // Invalid unit for convertToStandardUnit
      // @ts-expect-error test invalid unit
      expect(convertToStandardUnit("NO2", 50, "invalid_unit")).toBeNull();
    });

    it("rejects gaseous volumetric units (ppm, ppb) for solid particulates (PM2.5, PM10)", () => {
      expect(convertToStandardUnit("PM25", 50, "ppm")).toBeNull();
      expect(convertToStandardUnit("PM10", 100, "ppb")).toBeNull();
      expect(convertToStandardUnit("PB", 0.5, "ppm")).toBeNull();
    });

    it("converts PM2.5 from mg/m³ to µg/m³", () => {
      // 0.05 mg/m³ = 50 µg/m³
      const res = convertToStandardUnit("PM25", 0.05, "mg/m3");
      expect(res?.concentration).toBe(50);
      expect(res?.standardUnit).toBe("ug/m3");
    });
  });

  describe("Data Quality & Physical Maximum Guard", () => {
    it("flags extreme PM2.5 readings (> 5000 µg/m³) for quality review rather than silently discarding", () => {
      // Physical guard: Retains reading with SUSPICIOUS_EXTREME flag for traceability
      const extremeReading = normalizeMeasurement({
        pollutant: "PM25",
        concentration: 5500,
        unit: "ug/m3",
      });

      expect(extremeReading).not.toBeNull();
      expect(extremeReading?.concentration).toBe(5500);
      expect(extremeReading?.qualityStatus).toBe("SUSPICIOUS_EXTREME");
      expect(extremeReading?.isExtremeValue).toBe(true);
      expect(extremeReading?.qualityNotes).toContain("exceeds plausible physical threshold");
    });

    it("flags plausible severe pollution readings (1000 - 5000 µg/m³) as PLAUSIBLE_SEVERE", () => {
      const severeReading = normalizeMeasurement({
        pollutant: "PM25",
        concentration: 1200,
        unit: "ug/m3",
      });

      expect(severeReading).not.toBeNull();
      expect(severeReading?.qualityStatus).toBe("PLAUSIBLE_SEVERE");
      expect(severeReading?.isExtremeValue).toBe(true);
      expect(severeReading?.qualityNotes).toContain("severe pollution episode");
    });

    it("marks normal ambient concentrations as VALID", () => {
      const normalReading = normalizeMeasurement({
        pollutant: "PM25",
        concentration: 45,
        unit: "ug/m3",
      });

      expect(normalReading?.qualityStatus).toBe("VALID");
      expect(normalReading?.isExtremeValue).toBe(false);
    });

    it("rejects physically impossible negative concentrations", () => {
      expect(
        normalizeMeasurement({ pollutant: "PM25", concentration: -15, unit: "ug/m3" })
      ).toBeNull();
      expect(
        normalizeMeasurement({ pollutant: "CO", concentration: -0.5, unit: "mg/m3" })
      ).toBeNull();
    });

    it("leaves missing values (null, undefined) as missing", () => {
      expect(
        normalizeMeasurement({ pollutant: "PM25", concentration: null, unit: "ug/m3" })
      ).toBeNull();
      expect(
        normalizeMeasurement({ pollutant: "PM10", concentration: undefined, unit: "ug/m3" })
      ).toBeNull();

      // non-array input
      // @ts-expect-error test non-array
      expect(normalizeMeasurements(null)).toEqual([]);

      // duplicate pollutant replacement (latest wins)
      const list = normalizeMeasurements([
        { pollutant: "PM25", concentration: 30, unit: "ug/m3" },
        { pollutant: "PM25", concentration: 60, unit: "ug/m3" },
      ]);
      expect(list).toHaveLength(1);
      expect(list[0]?.concentration).toBe(60);
    });
  });

  describe("CPCB 16-Hour Data Availability Requirement", () => {
    it("enforces 16 hours minimum monitoring data for 24h pollutants", () => {
      // 18 hours >= 16h -> Valid
      const validPM = normalizeMeasurement({
        pollutant: "PM25",
        concentration: 45,
        unit: "ug/m3",
        dataAvailabilityHours: 18,
      });
      expect(validPM?.isDataAvailabilityValid).toBe(true);

      // 12 hours < 16h -> Invalid
      const invalidPM = normalizeMeasurement({
        pollutant: "PM25",
        concentration: 45,
        unit: "ug/m3",
        dataAvailabilityHours: 12,
      });
      expect(invalidPM?.isDataAvailabilityValid).toBe(false);
    });

    it("enforces 16 hours minimum data availability for 8-hour pollutants (CO, O3) as per CPCB standard", () => {
      // CO averaging period is 8h, but CPCB requires >= 16h of data across the day to declare sub-index
      const validCO = normalizeMeasurement({
        pollutant: "CO",
        concentration: 1.5,
        unit: "mg/m3",
        dataAvailabilityHours: 16,
      });
      expect(validCO?.isDataAvailabilityValid).toBe(true);

      const invalidCO = normalizeMeasurement({
        pollutant: "CO",
        concentration: 1.5,
        unit: "mg/m3",
        dataAvailabilityHours: 10, // < 16h
      });
      expect(invalidCO?.isDataAvailabilityValid).toBe(false);
    });
  });

  describe("OpenWeatherMap Adapter", () => {
    it("normalizes real-world OpenWeatherMap payload and converts CO", () => {
      const owmComponents = {
        co: 1250.0, // in µg/m³ -> MUST convert to 1.25 mg/m³!
        no2: 45.2,
        o3: 65.4,
        so2: 12.1,
        pm2_5: 85.0,
        pm10: 160.0,
        nh3: 18.5,
      };

      const normalized = normalizeOpenWeatherMap(owmComponents);
      expect(normalized).toHaveLength(7);

      const coReading = normalized.find((r) => r.pollutant === "CO");
      expect(coReading).toBeDefined();
      expect(coReading?.concentration).toBe(1.25);
      expect(coReading?.standardUnit).toBe("mg/m3");

      const pm25Reading = normalized.find((r) => r.pollutant === "PM25");
      expect(pm25Reading?.concentration).toBe(85.0);
      expect(pm25Reading?.standardUnit).toBe("ug/m3");
    });
  });

  describe("Data Traceability & Anti-Reverse-Engineering", () => {
    it("strictly rejects reverse-engineered EPA data", () => {
      const check = validateTraceability({ isReverseEngineeredEPA: true });
      expect(check.isValid).toBe(false);
      expect(check.reason).toContain("Reverse-calculating raw concentrations");
    });

    it("approves genuine observed environmental data", () => {
      const check = validateTraceability({ isReverseEngineeredEPA: false, dataType: "OBSERVED" });
      expect(check.isValid).toBe(true);
    });
  });
});
