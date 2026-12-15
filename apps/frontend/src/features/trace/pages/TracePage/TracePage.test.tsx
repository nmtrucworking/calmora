import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@app/providers/LanguageContext";
import { RouterContext } from "@app/router/RouterState";
import {
  clearQrAccess,
  saveTraceCodeAccess,
} from "@features/qr/services/qrAccessSession";
import { ProvenanceMap } from "@features/trace/components/ProvenanceMap";
import { buildSupplyChainWaypoints, matchTerroirRegion } from "@features/trace/data/terroirAtlas";
import { resolveQr } from "@shared/api/qr";
import TracePage from "./index";
import TraceSupportPage from "../TraceSupportPage";

afterEach(() => {
  clearQrAccess();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("TracePage, ProvenanceMap & TraceSupportPage SSR rendering", () => {
  it("resolves Vietnamese terroir regions (e.g. Lâm Đồng & An Giang) into exact coordinates and supply-chain routes", () => {
    expect(matchTerroirRegion("Lâm Đồng")?.id).toBe("lam-dong");
    expect(matchTerroirRegion("An Giang")?.id).toBe("an-giang");

    const route = buildSupplyChainWaypoints(
      { teaRegion: "Lâm Đồng", lotusRegion: "An Giang" },
      [],
      "vi",
    );
    expect(route.waypoints).toHaveLength(3);
    expect(route.waypoints[0].title).toBe("Lâm Đồng");
    expect(route.waypoints[1].title).toBe("An Giang");
    expect(route.totalDistanceKm).toBeGreaterThan(200);

    const mapMarkup = renderToStaticMarkup(
      <LanguageProvider>
        <ProvenanceMap sourceSummary={{ teaRegion: "Lâm Đồng", lotusRegion: "An Giang" }} timeline={[]} />
      </LanguageProvider>,
    );
    expect(mapMarkup).toContain("Bản đồ thổ nhưỡng &amp; chuỗi cung ứng");
    expect(mapMarkup).toContain("QĐ. Hoàng Sa (Việt Nam)");
    expect(mapMarkup).toContain("QĐ. Trường Sa (Việt Nam)");
    expect(mapMarkup).toContain("10.5216°N, 105.1259°E");
  });

  it("renders manual code lookup view at /trace when publicCode is empty without exposing mock scenario cards", () => {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider value={{ pathname: "/trace", search: "", navigate: () => undefined }}>
          <TracePage publicCode="" />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Kiểm tra nguồn gốc &amp; xác thực sản phẩm");
    expect(markup).toContain("Tra cứu mã");
    expect(markup).not.toContain("Bộ kịch bản giả lập thực tế chuỗi cung ứng Senova Petal Pack");
  });

  it("requires QR scan or code entry before viewing /trace/:code directly", () => {
    clearQrAccess();
    const gatedMarkup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider value={{ pathname: "/trace/U7K9M4C8Q2", search: "", navigate: () => undefined }}>
          <TracePage publicCode="U7K9M4C8Q2" />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(gatedMarkup).toContain("Yêu cầu quét mã QR hoặc nhập mã truy xuất");
  });

  it("maps QR codes in production build mode even when API is cold-starting or static", async () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL", "https://api.senova.vn");
    vi.stubEnv("VITE_ENABLE_TRACE_SIMULATION", "true");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const resolvedUnit = await resolveQr("U7K9M4C8Q2");
    expect(resolvedUnit.status).toBe("active");
    expect(resolvedUnit.flowType).toBe("unit-trace");
    expect(resolvedUnit.traceUrl).toBe("/trace/U7K9M4C8Q2");
  });

  it("renders loading skeleton state while resolving an authorized trace code without leaking fake status", () => {
    saveTraceCodeAccess("U7K9M4C8Q2");
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider value={{ pathname: "/trace/U7K9M4C8Q2", search: "", navigate: () => undefined }}>
          <TracePage publicCode="U7K9M4C8Q2" />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Đang đối chiếu hồ sơ truy xuất và bằng chứng dữ liệu");
    expect(markup).not.toContain("Đã kích hoạt");
  });

  it("pre-fills normalized public code on TraceSupportPage", () => {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider value={{ pathname: "/trace/pp-2601-a/support", search: "", navigate: () => undefined }}>
          <TraceSupportPage publicCode="pp-2601-a" />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Gửi yêu cầu đối chiếu sản phẩm");
    expect(markup).toContain("value=\"PP-2601-A\"");
  });
});
