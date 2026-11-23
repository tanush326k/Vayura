/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/providers/data-gov.test.ts
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataGovInAdapter } from "@/lib/providers/data-gov";

describe("India Open Government Data (data.gov.in) Adapter", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe("Unconfigured Behavior (Architectural Guard)", () => {
    it("cleanly reports unconfigured when API key is missing without fabricating endpoints", async () => {
      const adapter = new DataGovInAdapter({
        apiKey: undefined,
        resourceId: "test-resource-id",
      });

      const status = adapter.getStatus();
      expect(status.isConfigured).toBe(false);
      expect(status.reason).toContain("DATA_GOV_IN_API_KEY");

      const result = await adapter.getOfficialRecords();
      expect(result.status).toBe("UNCONFIGURED");
      expect(result.observations).toEqual([]);
    });

    it("cleanly reports unconfigured when Resource ID is missing", async () => {
      const adapter = new DataGovInAdapter({
        apiKey: "some-key",
        resourceId: undefined,
      });

      const status = adapter.getStatus();
      expect(status.isConfigured).toBe(false);
      expect(status.reason).toContain("DATA_GOV_IN_RESOURCE_ID");

      const result = await adapter.getOfficialRecords();
      expect(result.status).toBe("UNCONFIGURED");
    });
  });

  describe("Configured Behavior", () => {
    let adapter: DataGovInAdapter;

    beforeEach(() => {
      adapter = new DataGovInAdapter({
        apiKey: "valid-api-key",
        resourceId: "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69",
        baseUrl: "https://api.data.gov.in/resource",
        timeoutMs: 1000,
      });
    });

    it("queries verified endpoint with filters and normalizes official records", async () => {
      const mockApiResponse = {
        records: [
          {
            city: "Delhi",
            station: "Anand Vihar, Delhi - DPCC",
            pollutant_id: "PM2.5",
            avg_value: "185.0",
            unit: "ug/m3",
            last_update: "2026-11-23 12:00:00",
          },
          {
            city: "Delhi",
            station: "Anand Vihar, Delhi - DPCC",
            pollutant_id: "CO",
            avg_value: "1.8",
            unit: "mg/m3",
            last_update: "2026-11-23 12:00:00",
          },
        ],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const result = await adapter.getOfficialRecords({ city: "Delhi", limit: 10 });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=valid-api-key&format=json&limit=10&filters[city]=Delhi"),
        expect.any(Object)
      );

      expect(result.status).toBe("SUCCESS");
      expect(result.observations).toHaveLength(2);

      const pm25Obs = result.observations[0];
      expect(pm25Obs.pollutant).toBe("PM25");
      expect(pm25Obs.concentration).toBe(185);
      expect(pm25Obs.dataType).toBe("OBSERVED");
      expect(pm25Obs.attribution?.name).toContain("Open Government Data");
    });

    it("handles HTTP 500 error from data.gov.in gracefully", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      } as unknown as Response);

      const result = await adapter.getOfficialRecords({ city: "Delhi" });
      expect(result.status).toBe("ERROR");
      expect(result.message).toContain("HTTP 500");
      expect(result.observations).toEqual([]);
    });

    it("handles request timeouts gracefully", async () => {
      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      global.fetch = vi.fn().mockRejectedValue(abortError);

      const result = await adapter.getOfficialRecords();
      expect(result.status).toBe("ERROR");
      expect(result.message).toContain("aborted");
    });
  });
});
