import { beforeEach, describe, expect, it } from "vitest";
import { resolveQrCode } from "@features/qr/services/qrRegistry";
import { TraceApiError } from "@shared/api/trace";
import {
  activateMockUnit,
  getMockBatchTrace,
  getMockUnitTrace,
  listMockPetalPackDirectory,
  PETAL_PACK_TRACE_MOCKDATA,
  resetMockActivations,
} from "./petalPackTraceMock";
import { buildSupplyChainWaypoints } from "./terroirAtlas";

describe("Senova Petal Pack Traceability Mockdata (An Giang · Lâm Đồng · TP.HCM)", () => {
  beforeEach(() => {
    resetMockActivations();
  });

  it("provides canonical An Giang lotus, Lam Dong tea, and Ho Chi Minh City retail provenance across active batches", () => {
    const pilotBatchVi = getMockBatchTrace("PP-2601-A", "vi");
    expect(pilotBatchVi).toBeDefined();
    expect(pilotBatchVi?.sourceSummary.lotusRegion).toBe("An Giang");
    expect(pilotBatchVi?.sourceSummary.teaRegion).toBe("Lâm Đồng");
    expect(String(pilotBatchVi?.sourceSummary.teaType)).toContain("búp sen sấy khô nguyên bông");
    expect(String(pilotBatchVi?.sourceSummary.distributionRegion)).toContain("TP. Hồ Chí Minh");
    expect(pilotBatchVi?.timeline).toHaveLength(7);
    expect(pilotBatchVi?.timeline[6].type).toBe("retail_distributed_hcm");
    expect(pilotBatchVi?.documents).toHaveLength(4);
    expect(pilotBatchVi?.proof?.status).toBe("confirmed");
    expect(pilotBatchVi?.proof?.match).toBe(true);

    const route = buildSupplyChainWaypoints(pilotBatchVi!.sourceSummary, pilotBatchVi!.timeline, "vi");
    expect(route.waypoints).toHaveLength(3);
    expect(route.waypoints[0].title).toBe("Lâm Đồng");
    expect(route.waypoints[1].title).toBe("An Giang");
    expect(route.waypoints[2].title).toContain("TP. Hồ Chí Minh");

    const boutiqueBatchEn = getMockBatchTrace("pp-2612-hcm01", "en");
    expect(boutiqueBatchEn).toBeDefined();
    expect(boutiqueBatchEn?.sourceSummary.teaRegion).toBe("Lam Dong Highlands");
    expect(String(boutiqueBatchEn?.sourceSummary.distributionRegion)).toContain("Ho Chi Minh City");
    expect(boutiqueBatchEn?.timeline[0].locationLabel).toContain("Lam Dong");
  });

  it("excludes all deprecated non-SSOT ingredient claims from mockdata", () => {
    const serialized = JSON.stringify(PETAL_PACK_TRACE_MOCKDATA).toLowerCase();
    expect(serialized).not.toContain("cánh sen sấy tạo hình búp");
    expect(serialized).not.toContain("thái nguyên");
    expect(serialized).not.toContain("shan tuyết");
  });

  it("supports one-time physical seal activation and full verification statuses for HCMC units", () => {
    const unactivated = getMockUnitTrace("U7K9M4C8Q2", "vi");
    expect(unactivated?.verification.status).toBe("valid-unactivated");
    expect(String(unactivated?.trace.sourceSummary.retailPointHcm)).toContain("Quận 1, TP. Hồ Chí Minh");

    expect(() => activateMockUnit("U7K9M4C8Q2", "WRONG-CODE-0000")).toThrowError(
      expect.objectContaining({ code: "SECRET_CODE_INVALID" } satisfies Partial<TraceApiError>),
    );

    const firstActivation = activateMockUnit("U7K9M4C8Q2", "senv-2601-hcm9");
    expect(firstActivation.result).toBe("activated");
    expect(firstActivation.verificationStatus).toBe("activated");

    const afterActivation = getMockUnitTrace("U7K9M4C8Q2", "vi");
    expect(afterActivation?.verification.status).toBe("activated");
    expect(afterActivation?.verification.activatedAt).toBeTruthy();

    const secondActivation = activateMockUnit("U7K9M4C8Q2", "SENV-2601-HCM9");
    expect(secondActivation.result).toBe("already-activated");

    expect(getMockUnitTrace("PP26HCM2B9M4", "vi")?.verification.status).toBe("activated");
    expect(getMockUnitTrace("PP26HCM5N7P4", "vi")?.verification.status).toBe("not-distributed");
    expect(getMockUnitTrace("PP26HCM9R2W6", "vi")?.verification.status).toBe("recheck");
    expect(getMockUnitTrace("PP26HCM4X8V3", "vi")?.verification.status).toBe("suspicious");
    expect(getMockUnitTrace("PP25RCL7M3T8", "vi")?.verification.status).toBe("recalled");
  });

  it("resolves mock unit and seasonal batch QR codes to /trace/:code while preserving PP-2601-A experience flow", () => {
    const pilotExperienceQr = resolveQrCode("PP-2601-A");
    expect(pilotExperienceQr.redirectUrl).toContain("/experience/petal-pack");

    const unitQr = resolveQrCode("u7k9m4c8q2");
    expect(unitQr.status).toBe("active");
    expect(unitQr.flowType).toBe("unit-trace");
    expect(unitQr.traceUrl).toBe("/trace/U7K9M4C8Q2");
    expect(unitQr.ticket).toBeTruthy();

    const batchQr = resolveQrCode("PP-2612-HCM01");
    expect(batchQr.status).toBe("active");
    expect(batchQr.flowType).toBe("batch-trace");
    expect(batchQr.traceUrl).toBe("/trace/PP-2612-HCM01");

    const directory = listMockPetalPackDirectory();
    expect(directory.batches).toHaveLength(3);
    expect(directory.units).toHaveLength(9);
  });
});
