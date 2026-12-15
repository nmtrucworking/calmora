import type { Language } from "@app/providers/LanguageContext";
import rawSsot from "./senovaProvenanceSsot.json";

export type SsotClaimStatus =
  | "canonical_primary"
  | "map_reference_only"
  | "editorial_heritage_reference";

export type SsotNodeType = "lotus_terroir" | "tea_terroir" | "craft_facility";

export type BilingualText = Record<Language, string>;

export type SsotTerroirNode = {
  id: string;
  isoCode: string;
  facilityCode?: string;
  nodeType: SsotNodeType;
  claimStatus: SsotClaimStatus;
  aliases: string[];
  lat: number;
  lng: number;
  name: BilingualText;
  subregion: BilingualText;
  subLocalities: string[];
  elevation: BilingualText;
  terroir: BilingualText;
  protocol: BilingualText;
  linkedEntityIds: string[];
  occurrences: string[];
};

export type SsotLotusCultivar = {
  id: string;
  scientificName: string;
  name: BilingualText;
  originNodeId: string;
  claimStatus: SsotClaimStatus;
  harvestSeason: BilingualText;
  sensoryProfile: BilingualText;
  usedInProducts: string[];
  editorialNote?: string;
  occurrences: string[];
};

export type SsotBaseTea = {
  id: string;
  scientificName: string;
  name: BilingualText;
  originNodeId: string;
  claimStatus: SsotClaimStatus;
  pluckingStandard: BilingualText;
  sensoryProfile: BilingualText;
  usedInProducts: string[];
  editorialNote?: string;
  occurrences: string[];
};

export type SsotAuditDiscrepancy = {
  id: string;
  category: string;
  severity: "high" | "medium" | "low";
  summary: string;
  conflictingSources: { source: string; value: string }[];
  ssotResolution: string;
};

export type SenovaProvenanceSsot = typeof rawSsot;

export const SENOVA_PROVENANCE_SSOT = rawSsot;

export function getSsotTerroirNodes(): SsotTerroirNode[] {
  return SENOVA_PROVENANCE_SSOT.locations.terroirAndCraftNodes as SsotTerroirNode[];
}

export function getSsotLotusCultivars(): SsotLotusCultivar[] {
  return SENOVA_PROVENANCE_SSOT.lotusTaxonomy.cultivars as SsotLotusCultivar[];
}

export function getSsotBaseTeas(): SsotBaseTea[] {
  return SENOVA_PROVENANCE_SSOT.teaTaxonomy.baseTeas as SsotBaseTea[];
}

export function getSsotAuditDiscrepancies(): SsotAuditDiscrepancy[] {
  return SENOVA_PROVENANCE_SSOT.auditDiscrepancies as SsotAuditDiscrepancy[];
}

export function getAdminTraceSsotPresets(): {
  allRegions: string[];
  lotusRegions: string[];
  teaRegions: string[];
  craftFacilities: string[];
  teaTypes: string[];
  processingMethods: string[];
} {
  const nodes = getSsotTerroirNodes();
  const lotusRegions = nodes
    .filter((node) => node.nodeType === "lotus_terroir")
    .map((node) => node.name.vi);
  const teaRegions = nodes
    .filter((node) => node.nodeType === "tea_terroir")
    .map((node) => node.name.vi);
  const craftFacilities = nodes
    .filter((node) => node.nodeType === "craft_facility")
    .map((node) => `${node.subregion.vi} · ${node.name.vi}`);

  return {
    allRegions: [...lotusRegions, ...teaRegions, ...craftFacilities],
    lotusRegions,
    teaRegions,
    craftFacilities,
    teaTypes: [
      ...SENOVA_PROVENANCE_SSOT.teaTaxonomy.scentedTeaExpressions.map((item) => item.name.vi),
      ...SENOVA_PROVENANCE_SSOT.teaTaxonomy.baseTeas.map((item) => item.name.vi),
    ],
    processingMethods: SENOVA_PROVENANCE_SSOT.craftAndMaterials.processingTechniques.map(
      (item) => item.name.vi,
    ),
  };
}
