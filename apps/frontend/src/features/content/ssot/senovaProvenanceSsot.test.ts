import { describe, expect, it } from "vitest";
import { buildSupplyChainWaypoints, matchTerroirRegion } from "@features/trace/data/terroirAtlas";
import {
  SENOVA_PROVENANCE_SSOT,
  getAdminTraceSsotPresets,
  getSsotAuditDiscrepancies,
  getSsotBaseTeas,
  getSsotLotusCultivars,
  getSsotTerroirNodes,
} from "./senovaProvenanceSsot";

describe("Senova Provenance & Taxonomy SSOT Dataset", () => {
  it("enforces An Giang whole dried lotus bud and Lam Dong green tea as the canonical ingredient truth", () => {
    expect(SENOVA_PROVENANCE_SSOT.canonicalIngredientTruth.lotus.regionId).toBe("an-giang");
    expect(SENOVA_PROVENANCE_SSOT.canonicalIngredientTruth.lotus.materialFormId).toBe(
      "part-bup-sen-say-kho",
    );
    expect(SENOVA_PROVENANCE_SSOT.canonicalIngredientTruth.lotus.materialFormLabel.vi).toContain(
      "Búp sen sấy khô",
    );
    expect(SENOVA_PROVENANCE_SSOT.canonicalIngredientTruth.tea.regionId).toBe("lam-dong");
    expect(SENOVA_PROVENANCE_SSOT.canonicalIngredientTruth.tea.teaId).toBe("tea-green-lam-dong");

    const fallbackRoute = buildSupplyChainWaypoints({}, [], "vi");
    expect(fallbackRoute.waypoints[0].title).toBe("Lâm Đồng");
    expect(fallbackRoute.waypoints[1].title).toBe("An Giang");
  });

  it("maintains unique IDs, valid Vietnam coordinates, and bilingual fields across all terroir nodes", () => {
    const nodes = getSsotTerroirNodes();
    expect(nodes.length).toBeGreaterThanOrEqual(8);

    const ids = new Set<string>();
    for (const node of nodes) {
      expect(ids.has(node.id)).toBe(false);
      ids.add(node.id);
      expect(node.lat).toBeGreaterThan(8);
      expect(node.lat).toBeLessThan(24);
      expect(node.lng).toBeGreaterThan(102);
      expect(node.lng).toBeLessThan(110);
      expect(node.name.vi.length).toBeGreaterThan(0);
      expect(node.name.en.length).toBeGreaterThan(0);
      expect(node.aliases.length).toBeGreaterThan(0);
    }
  });

  it("links every lotus cultivar and base tea variety to a valid origin node in the SSOT", () => {
    const nodeIds = new Set(getSsotTerroirNodes().map((node) => node.id));

    for (const cultivar of getSsotLotusCultivars()) {
      expect(nodeIds.has(cultivar.originNodeId)).toBe(true);
      expect(cultivar.scientificName).toContain("Nelumbo nucifera");
    }

    for (const tea of getSsotBaseTeas()) {
      expect(nodeIds.has(tea.originNodeId)).toBe(true);
      expect(tea.scientificName).toContain("Camellia sinensis");
    }
  });

  it("resolves canonical regions and map reference localities via terroirAtlas", () => {
    expect(matchTerroirRegion("Đầu nguồn sông Hậu - An Giang")?.id).toBe("an-giang");
    expect(matchTerroirRegion("Cao nguyên Bảo Lộc - Cầu Đất")?.id).toBe("lam-dong");
    expect(matchTerroirRegion("FACILITY-HCM-01")?.id).toBe("senova-hcm");
    expect(matchTerroirRegion("Sen Bách Diệp Đầm Trị")?.id).toBe("ha-noi");
    expect(matchTerroirRegion("Bình minh Quảng Bá Tây Hồ")?.id).toBe("ha-noi");
  });

  it("exposes structured admin presets prioritizing An Giang & Lam Dong first", () => {
    const presets = getAdminTraceSsotPresets();
    expect(presets.lotusRegions[0]).toBe("An Giang");
    expect(presets.teaRegions[0]).toBe("Lâm Đồng");
    expect(presets.teaTypes.length).toBeGreaterThanOrEqual(3);
    expect(presets.processingMethods.length).toBeGreaterThanOrEqual(2);

    const discrepancies = getSsotAuditDiscrepancies();
    expect(discrepancies.length).toBeGreaterThanOrEqual(4);
    expect(SENOVA_PROVENANCE_SSOT.productCatalogSsot.map((p) => p.slug)).toEqual([
      "classic",
      "petal-pack",
      "gift-set",
    ]);
  });
});
