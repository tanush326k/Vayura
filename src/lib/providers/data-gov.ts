/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/providers/data-gov.ts
 *
 * India Open Government Data (data.gov.in) client adapter.
 *
 * ARCHITECTURAL MANDATE:
 * "India Open Government Data — official Indian station data, only after
 * verifying the actual supported API endpoint and access requirements.
 * Do not invent endpoints."
 *
 * This adapter verifies whether credentials and catalog resource ID are configured.
 * If unconfigured, it cleanly reports unavailability without fabricating URLs or fake data.
 */

import {
  canonicalizePollutantCode,
  canonicalizeUnit,
  normalizeMeasurement,
} from "../aqi/normalize";
import { PollutantCode } from "../aqi/types";
import { StationMetadata, UnifiedObservation } from "../data/types";

const DATA_GOV_IN_BASE_URL = "https://api.data.gov.in/resource";
const DEFAULT_TIMEOUT_MS = 8000;

export interface DataGovConfig {
  apiKey?: string;
  resourceId?: string;
  baseUrl?: string;
  timeoutMs?: number;
}

export interface DataGovStatus {
  isConfigured: boolean;
  reason?: string;
  resourceId?: string;
}

export class DataGovInAdapter {
  private apiKey?: string;
  private resourceId?: string;
  private baseUrl: string;
  private timeoutMs: number;

  constructor(config?: DataGovConfig) {
    this.apiKey = config?.apiKey ?? process.env.DATA_GOV_IN_API_KEY;
    this.resourceId = config?.resourceId ?? process.env.DATA_GOV_IN_RESOURCE_ID;
    this.baseUrl = config?.baseUrl ?? DATA_GOV_IN_BASE_URL;
    this.timeoutMs = config?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  /**
   * Verifies if data.gov.in integration is safely configured.
   */
  getStatus(): DataGovStatus {
    if (!this.apiKey || this.apiKey.trim().length === 0) {
      return {
        isConfigured: false,
        reason: "DATA_GOV_IN_API_KEY environment variable is not configured",
      };
    }

    if (!this.resourceId || this.resourceId.trim().length === 0) {
      return {
        isConfigured: false,
        reason: "DATA_GOV_IN_RESOURCE_ID environment variable is not configured",
      };
    }

    return {
      isConfigured: true,
      resourceId: this.resourceId,
    };
  }

  /**
   * Fetches official Indian station records when verified credentials are provided.
   */
  async getOfficialRecords(filters?: {
    city?: string;
    state?: string;
    station?: string;
    limit?: number;
  }): Promise<{
    status: "UNCONFIGURED" | "SUCCESS" | "ERROR";
    message: string;
    observations: UnifiedObservation[];
  }> {
    const status = this.getStatus();
    if (!status.isConfigured) {
      return {
        status: "UNCONFIGURED",
        message: status.reason || "Provider is unconfigured",
        observations: [],
      };
    }

    const limit = filters?.limit ?? 50;
    let url = `${this.baseUrl}/${this.resourceId}?api-key=${encodeURIComponent(
      this.apiKey!
    )}&format=json&limit=${limit}`;

    if (filters?.city) {
      url += `&filters[city]=${encodeURIComponent(filters.city)}`;
    }
    if (filters?.state) {
      url += `&filters[state]=${encodeURIComponent(filters.state)}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "Vayura-EverydayAirIntelligence/1.0",
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          status: "ERROR",
          message: `data.gov.in API returned HTTP ${response.status}: ${response.statusText}`,
          observations: [],
        };
      }

      const json = await response.json();
      const records = json.records || [];
      const observations: UnifiedObservation[] = [];

      for (const rec of records) {
        // Standard OGD air quality records typically have:
        // { city, station, pollutant_id, min_value, max_value, avg_value, last_update }
        const pCode = canonicalizePollutantCode(rec.pollutant_id || rec.pollutant);
        if (!pCode) continue;

        const val = Number(rec.avg_value ?? rec.value);
        if (!Number.isFinite(val)) continue;

        const unit = canonicalizeUnit(rec.unit || "ug/m3") || "ug/m3";
        const normalized = normalizeMeasurement({
          pollutant: pCode,
          concentration: val,
          unit,
        });

        if (!normalized) continue;

        observations.push({
          pollutant: normalized.pollutant,
          concentration: normalized.concentration,
          unit: normalized.standardUnit,
          sourceProvider: "data.gov.in (Official CPCB / SPCB)",
          stationId: rec.station || undefined,
          stationName: rec.station || undefined,
          measurementTimestamp: rec.last_update
            ? new Date(rec.last_update).toISOString()
            : new Date().toISOString(),
          retrievalTimestamp: new Date().toISOString(),
          dataType: "OBSERVED",
          averagingPeriodHours: normalized.averagingPeriodHours,
          dataAvailabilityHours: normalized.dataAvailabilityHours,
          qualityStatus: normalized.qualityStatus,
          attribution: {
            name: "Open Government Data (OGD) Platform India",
            provider: "data.gov.in / CPCB",
            url: "https://data.gov.in",
            license: "Government Open Data License - India (GODL)",
          },
        });
      }

      return {
        status: "SUCCESS",
        message: `Successfully retrieved ${observations.length} official records`,
        observations,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        status: "ERROR",
        message: `Failed to query data.gov.in: ${msg}`,
        observations: [],
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const defaultDataGovIn = new DataGovInAdapter();
