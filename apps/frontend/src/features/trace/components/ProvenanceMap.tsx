import { useMemo, useState } from "react";
import { Compass, ExternalLink, Layers, MapPin, Mountain, Sparkles } from "lucide-react";
import { useLanguage } from "@app/providers/LanguageContext";
import type { TraceTimelineItem } from "@features/trace/types";
import { buildSupplyChainWaypoints, type ProvenanceWaypoint } from "@features/trace/data/terroirAtlas";
import styles from "../pages/TracePage/TracePage.module.css";

type ProvenanceMapProps = {
  sourceSummary: Record<string, unknown>;
  timeline: TraceTimelineItem[];
};

const LON_MIN = 101.5;
const LON_MAX = 116.5;
const LAT_MIN = 7.8;
const LAT_MAX = 23.8;
const SVG_W = 500;
const SVG_H = 620;

function projectPoint(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * (SVG_W - 60) + 30;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (SVG_H - 60) + 30;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

// Accurate geographic coordinate outline of Vietnam mainland (lat, lng pairs)
const VIETNAM_MAINLAND_COORDS: [number, number][] = [
  [23.36, 105.32], [22.85, 104.78], [22.74, 103.85], [22.48, 102.72], [22.38, 102.18],
  [21.65, 102.85], [21.15, 103.25], [20.65, 104.35], [20.15, 104.88], [19.55, 104.05],
  [19.22, 104.22], [18.65, 105.12], [17.95, 105.75], [17.45, 106.25], [16.62, 106.58],
  [16.05, 107.22], [15.32, 107.45], [14.65, 107.55], [13.95, 107.45], [13.28, 107.58],
  [12.35, 107.35], [11.78, 106.55], [11.45, 105.95], [10.92, 105.82], [10.85, 105.15],
  [10.42, 104.48], [9.98, 105.08], [9.18, 104.82], [8.59, 104.72], [8.78, 105.22],
  [9.45, 105.98], [9.85, 106.58], [10.35, 106.82], [10.48, 107.28], [10.72, 107.85],
  [10.95, 108.35], [11.58, 109.12], [12.25, 109.25], [12.92, 109.42], [13.78, 109.25],
  [14.68, 109.08], [15.48, 108.75], [16.12, 108.22], [16.58, 107.68], [17.08, 107.08],
  [17.85, 106.52], [18.72, 105.78], [19.45, 105.85], [19.98, 106.12], [20.68, 106.68],
  [21.02, 107.38], [21.52, 107.98], [21.55, 107.45], [21.88, 106.82], [22.38, 106.68],
  [22.88, 106.62], [23.02, 105.88], [23.36, 105.32],
];

const PHU_QUOC_COORDS: [number, number][] = [
  [10.42, 103.88], [10.35, 104.04], [10.02, 104.03], [10.14, 103.92],
];

function buildSvgPolygon(coords: [number, number][]): string {
  return coords
    .map(([lat, lng], index) => {
      const { x, y } = projectPoint(lat, lng);
      return `${index === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ") + " Z";
}

function buildCurvedArc(from: { x: number; y: number }, to: { x: number; y: number }, bend = 34): string {
  const midX = (from.x + to.x) / 2 - bend;
  const midY = (from.y + to.y) / 2 - bend * 0.35;
  return `M ${from.x} ${from.y} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${to.x} ${to.y}`;
}

export function ProvenanceMap({ sourceSummary, timeline }: ProvenanceMapProps) {
  const { language } = useLanguage();
  const { waypoints, totalDistanceKm } = useMemo(
    () => buildSupplyChainWaypoints(sourceSummary, timeline, language),
    [language, sourceSummary, timeline],
  );
  const [selectedId, setSelectedId] = useState<string>(waypoints[1]?.id ?? waypoints[0]?.id ?? "");
  const [mapMode, setMapMode] = useState<"route" | "satellite">("route");

  const activeWaypoint: ProvenanceWaypoint =
    waypoints.find((item) => item.id === selectedId) ?? waypoints[0];

  const copy = language === "vi"
    ? {
        eyebrow: "Bản đồ thổ nhưỡng & chuỗi cung ứng",
        title: "Hành trình hội tụ từ vùng nguyên liệu đến xưởng chế tác",
        routeTab: "Bản đồ tuyến hành trình",
        liveTab: "Bản đồ tọa độ thực địa",
        distanceLabel: "Tổng quãng đường hội tụ nguyên liệu",
        coordsLabel: "Tọa độ địa lý",
        elevationLabel: "Độ cao & vi khí hậu",
        terroirLabel: "Đặc trưng thổ nhưỡng",
        protocolLabel: "Quy chuẩn thu hái & kiểm soát",
        openGoogleMaps: "Mở vị trí trên Google Maps",
        hoangSa: "QĐ. Hoàng Sa (Việt Nam)",
        truongSa: "QĐ. Trường Sa (Việt Nam)",
        eastSea: "BIỂN ĐÔNG",
      }
    : {
        eyebrow: "Terroir & supply-chain cartography",
        title: "Convergence from harvest terroir to finishing atelier",
        routeTab: "Terroir route map",
        liveTab: "Interactive geographic map",
        distanceLabel: "Total ingredient convergence route",
        coordsLabel: "Geographic coordinates",
        elevationLabel: "Elevation & micro-climate",
        terroirLabel: "Terroir profile",
        protocolLabel: "Harvest & quality protocol",
        openGoogleMaps: "Open location in Google Maps",
        hoangSa: "Hoang Sa Archipelago (Vietnam)",
        truongSa: "Truong Sa Archipelago (Vietnam)",
        eastSea: "EAST SEA",
      };

  const mainlandPath = useMemo(() => buildSvgPolygon(VIETNAM_MAINLAND_COORDS), []);
  const phuQuocPath = useMemo(() => buildSvgPolygon(PHU_QUOC_COORDS), []);
  const projected = useMemo(
    () => waypoints.map((wp) => ({ ...wp, pt: projectPoint(wp.lat, wp.lng) })),
    [waypoints],
  );
  const craftNode = projected.find((item) => item.role === "craft") ?? projected[projected.length - 1];
  const hoangSaPt = projectPoint(16.5, 112.0);
  const truongSaPt = projectPoint(10.0, 114.0);
  const eastSeaPt = projectPoint(13.6, 112.6);

  const bboxDelta = 0.28;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(activeWaypoint.lng - bboxDelta).toFixed(4)}%2C${(activeWaypoint.lat - bboxDelta).toFixed(4)}%2C${(activeWaypoint.lng + bboxDelta).toFixed(4)}%2C${(activeWaypoint.lat + bboxDelta).toFixed(4)}&layer=mapnik&marker=${activeWaypoint.lat.toFixed(4)}%2C${activeWaypoint.lng.toFixed(4)}`;
  const googleMapsUrl = `https://www.google.com/maps?q=${activeWaypoint.lat},${activeWaypoint.lng}`;

  return (
    <section className={styles.mapSection} aria-labelledby="provenance-map-heading">
      <div className={styles.mapHeader}>
        <div>
          <p className={styles.goldEyebrow}>{copy.eyebrow}</p>
          <h2 id="provenance-map-heading" className={styles.mapTitle}>{copy.title}</h2>
        </div>
        <div className={styles.mapControls}>
          <div className={styles.mapModeSwitch} role="tablist" aria-label={copy.eyebrow}>
            <button
              type="button"
              role="tab"
              aria-selected={mapMode === "route"}
              className={`${styles.mapModeBtn} ${mapMode === "route" ? styles.mapModeBtnActive : ""}`}
              onClick={() => setMapMode("route")}
            >
              <Compass size={14} aria-hidden="true" /> {copy.routeTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapMode === "satellite"}
              className={`${styles.mapModeBtn} ${mapMode === "satellite" ? styles.mapModeBtnActive : ""}`}
              onClick={() => setMapMode("satellite")}
            >
              <Layers size={14} aria-hidden="true" /> {copy.liveTab}
            </button>
          </div>
          <span className={styles.distanceBadge}>≈ {totalDistanceKm.toLocaleString()} km</span>
        </div>
      </div>

      <div className={styles.mapGrid}>
        <div className={styles.mapCanvasWrap}>
          {mapMode === "route" ? (
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className={styles.mapSvg}
              role="img"
              aria-label={copy.title}
            >
              {[10, 15, 20].map((lat) => {
                const { y } = projectPoint(lat, LON_MIN);
                return (
                  <g key={`lat-${lat}`}>
                    <line x1={20} x2={SVG_W - 20} y1={y} y2={y} className={styles.mapGridLine} />
                    <text x={24} y={y - 5} className={styles.mapCoordText}>{lat}°N</text>
                  </g>
                );
              })}
              {[105, 110, 115].map((lng) => {
                const { x } = projectPoint(LAT_MIN, lng);
                return (
                  <g key={`lng-${lng}`}>
                    <line x1={x} x2={x} y1={20} y2={SVG_H - 20} className={styles.mapGridLine} />
                    <text x={x + 4} y={SVG_H - 24} className={styles.mapCoordText}>{lng}°E</text>
                  </g>
                );
              })}

              <path d={mainlandPath} className={styles.mapLand} />
              <path d={phuQuocPath} className={styles.mapLand} />

              {/* Sovereign Vietnamese archipelagos */}
              <g className={styles.mapArchipelago}>
                <circle cx={hoangSaPt.x} cy={hoangSaPt.y} r={3} />
                <circle cx={hoangSaPt.x + 8} cy={hoangSaPt.y + 4} r={2} />
                <circle cx={hoangSaPt.x - 6} cy={hoangSaPt.y + 6} r={2} />
                <text x={hoangSaPt.x - 42} y={hoangSaPt.y - 10} className={styles.mapIslandLabel}>{copy.hoangSa}</text>
              </g>
              <g className={styles.mapArchipelago}>
                <circle cx={truongSaPt.x} cy={truongSaPt.y} r={3} />
                <circle cx={truongSaPt.x - 10} cy={truongSaPt.y + 7} r={2} />
                <circle cx={truongSaPt.x + 9} cy={truongSaPt.y - 5} r={2} />
                <circle cx={truongSaPt.x + 4} cy={truongSaPt.y + 10} r={1.8} />
                <text x={truongSaPt.x - 58} y={truongSaPt.y + 24} className={styles.mapIslandLabel}>{copy.truongSa}</text>
              </g>
              <text x={eastSeaPt.x - 24} y={eastSeaPt.y} className={styles.mapSeaLabel}>{copy.eastSea}</text>

              {/* Supply-chain convergence arcs */}
              {craftNode
                ? projected
                    .filter((item) => item.id !== craftNode.id)
                    .map((origin, idx) => (
                      <path
                        key={`arc-${origin.id}`}
                        d={buildCurvedArc(origin.pt, craftNode.pt, idx === 0 ? 32 : -26)}
                        className={origin.id === activeWaypoint.id ? styles.mapArcActive : styles.mapArc}
                      />
                    ))
                : null}

              {/* Interactive Terroir & Atelier Pins */}
              {projected.map((wp) => {
                const isSelected = wp.id === activeWaypoint.id;
                return (
                  <g
                    key={wp.id}
                    className={styles.mapPinGroup}
                    onClick={() => setSelectedId(wp.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${wp.order} · ${wp.roleLabel}: ${wp.title}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(wp.id);
                      }
                    }}
                  >
                    {isSelected ? <circle cx={wp.pt.x} cy={wp.pt.y} r={18} className={styles.mapPinPulse} /> : null}
                    <circle
                      cx={wp.pt.x}
                      cy={wp.pt.y}
                      r={isSelected ? 9 : 6.5}
                      className={isSelected ? styles.mapPinCoreActive : styles.mapPinCore}
                    />
                    <text x={wp.pt.x + 13} y={wp.pt.y + 4} className={isSelected ? styles.mapPinLabelActive : styles.mapPinLabel}>
                      {wp.order} · {wp.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className={styles.liveMapFrameWrap}>
              <iframe
                key={activeWaypoint.id}
                title={`${activeWaypoint.roleLabel} — ${activeWaypoint.title}`}
                src={osmEmbedUrl}
                className={styles.liveMapIframe}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>

        <div className={styles.waypointSidebar}>
          <div className={styles.waypointTabs} role="tablist">
            {waypoints.map((wp) => {
              const active = wp.id === activeWaypoint.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.waypointTab} ${active ? styles.waypointTabActive : ""}`}
                  onClick={() => setSelectedId(wp.id)}
                >
                  <span className={styles.waypointOrder}>{wp.order}</span>
                  <div>
                    <small>{wp.roleLabel}</small>
                    <strong>{wp.title}</strong>
                  </div>
                </button>
              );
            })}
          </div>

          <article className={styles.waypointDetailCard} aria-live="polite">
            <div className={styles.waypointDetailHeader}>
              <span className={styles.waypointRoleTag}>{activeWaypoint.order} · {activeWaypoint.roleLabel}</span>
              <h3>{activeWaypoint.title}</h3>
              <p>{activeWaypoint.subregion}</p>
            </div>

            <dl className={styles.waypointSpecs}>
              <div>
                <dt><MapPin size={13} aria-hidden="true" /> {copy.coordsLabel}</dt>
                <dd>{activeWaypoint.lat.toFixed(4)}°N, {activeWaypoint.lng.toFixed(4)}°E</dd>
              </div>
              <div>
                <dt><Mountain size={13} aria-hidden="true" /> {copy.elevationLabel}</dt>
                <dd>{activeWaypoint.elevation}</dd>
              </div>
              <div>
                <dt><Sparkles size={13} aria-hidden="true" /> {copy.terroirLabel}</dt>
                <dd className={styles.waypointTerroirText}>{activeWaypoint.terroir}</dd>
              </div>
              <div className={styles.desktopOnlyProtocol}>
                <dt><Compass size={13} aria-hidden="true" /> {copy.protocolLabel}</dt>
                <dd>{activeWaypoint.protocol}</dd>
              </div>
            </dl>

            <details className={styles.mobileProtocolDetails}>
              <summary><Compass size={13} aria-hidden="true" /> {copy.protocolLabel}</summary>
              <p>{activeWaypoint.protocol}</p>
            </details>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.externalMapLink}
            >
              <span>{copy.openGoogleMaps}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
