import type { Language } from "@app/providers/LanguageContext";
import { getSsotTerroirNodes } from "@features/content/ssot/senovaProvenanceSsot";
import type { TraceTimelineItem } from "@features/trace/types";

export type WaypointRole = "tea" | "lotus" | "craft" | "checkpoint";

export type TerroirRegionProfile = {
  id: string;
  aliases: string[];
  lat: number;
  lng: number;
  name: Record<Language, string>;
  subregion: Record<Language, string>;
  elevation: Record<Language, string>;
  terroir: Record<Language, string>;
  protocol: Record<Language, string>;
};

export type ProvenanceWaypoint = {
  id: string;
  order: string;
  role: WaypointRole;
  roleLabel: string;
  title: string;
  subregion: string;
  lat: number;
  lng: number;
  elevation: string;
  terroir: string;
  protocol: string;
};

const TERROIR_ATLAS: TerroirRegionProfile[] = getSsotTerroirNodes();

function stripAccents(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function matchTerroirRegion(rawText: string | undefined | null): TerroirRegionProfile | undefined {
  if (!rawText) return undefined;
  const cleaned = stripAccents(String(rawText));
  if (!cleaned) return undefined;
  return TERROIR_ATLAS.find((profile) => profile.aliases.some((alias) => cleaned.includes(alias)));
}

function parseCoords(raw: unknown): { lat: number; lng: number } | undefined {
  if (!raw) return undefined;
  if (typeof raw === "string") {
    const parts = raw.split(",").map((item) => Number(item.trim()));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return { lat: parts[0], lng: parts[1] };
    }
  }
  if (typeof raw === "object" && raw !== null && "lat" in raw && "lng" in raw) {
    const lat = Number((raw as { lat: unknown }).lat);
    const lng = Number((raw as { lng: unknown }).lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  return undefined;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const calc =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(earthRadiusKm * 2 * Math.atan2(Math.sqrt(calc), Math.sqrt(1 - calc)));
}

export function buildSupplyChainWaypoints(
  sourceSummary: Record<string, unknown>,
  timeline: TraceTimelineItem[],
  language: Language,
): { waypoints: ProvenanceWaypoint[]; totalDistanceKm: number } {
  const roleLabels: Record<Language, Record<WaypointRole, string>> = {
    vi: {
      tea: "Vùng trà nền",
      lotus: "Vùng sen nguyên liệu",
      craft: "Xưởng chế tác & QA",
      checkpoint: "Điểm ghi nhận hành trình",
    },
    en: {
      tea: "Base tea terroir",
      lotus: "Lotus harvest origin",
      craft: "Craft & QA atelier",
      checkpoint: "Journey checkpoint",
    },
  };

  const waypoints: ProvenanceWaypoint[] = [];
  const teaRaw = typeof sourceSummary.teaRegion === "string" ? sourceSummary.teaRegion : "";
  const lotusRaw =
    typeof sourceSummary.lotusRegion === "string"
      ? sourceSummary.lotusRegion
      : typeof sourceSummary.region === "string"
        ? sourceSummary.region
        : "";
  const facilityRaw = typeof sourceSummary.facility === "string" ? sourceSummary.facility : "";

  const teaProfile = matchTerroirRegion(teaRaw) ?? TERROIR_ATLAS.find((item) => item.id === "lam-dong")!;
  const teaCoords = parseCoords(sourceSummary.teaCoords) ?? { lat: teaProfile.lat, lng: teaProfile.lng };
  waypoints.push({
    id: "waypoint-tea",
    order: "01",
    role: "tea",
    roleLabel: roleLabels[language].tea,
    title: teaRaw.trim() || teaProfile.name[language],
    subregion: teaProfile.subregion[language],
    lat: teaCoords.lat,
    lng: teaCoords.lng,
    elevation: teaProfile.elevation[language],
    terroir: teaProfile.terroir[language],
    protocol: teaProfile.protocol[language],
  });

  const lotusProfile = matchTerroirRegion(lotusRaw) ?? TERROIR_ATLAS.find((item) => item.id === "an-giang")!;
  const lotusCoords = parseCoords(sourceSummary.lotusCoords) ?? { lat: lotusProfile.lat, lng: lotusProfile.lng };
  waypoints.push({
    id: "waypoint-lotus",
    order: "02",
    role: "lotus",
    roleLabel: roleLabels[language].lotus,
    title: lotusRaw.trim() || lotusProfile.name[language],
    subregion: lotusProfile.subregion[language],
    lat: lotusCoords.lat,
    lng: lotusCoords.lng,
    elevation: lotusProfile.elevation[language],
    terroir: lotusProfile.terroir[language],
    protocol: lotusProfile.protocol[language],
  });

  const craftFromTimeline = timeline
    .map((ev) => matchTerroirRegion(ev.locationLabel))
    .find((prof) => prof?.id === "senova-hcm");
  const craftProfile =
    matchTerroirRegion(facilityRaw) ??
    craftFromTimeline ??
    TERROIR_ATLAS.find((item) => item.id === "senova-hcm")!;
  const craftCoords = parseCoords(sourceSummary.facilityCoords) ?? { lat: craftProfile.lat, lng: craftProfile.lng };
  waypoints.push({
    id: "waypoint-craft",
    order: "03",
    role: "craft",
    roleLabel: roleLabels[language].craft,
    title: facilityRaw.trim() || `${craftProfile.name[language]} · Senova Atelier`,
    subregion: craftProfile.subregion[language],
    lat: craftCoords.lat,
    lng: craftCoords.lng,
    elevation: craftProfile.elevation[language],
    terroir: craftProfile.terroir[language],
    protocol: craftProfile.protocol[language],
  });

  const teaToCraft = haversineKm(waypoints[0], waypoints[2]);
  const lotusToCraft = haversineKm(waypoints[1], waypoints[2]);
  return {
    waypoints,
    totalDistanceKm: teaToCraft + lotusToCraft,
  };
}
