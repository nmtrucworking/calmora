import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Leaf,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { useLanguage, type Language } from "@app/providers/LanguageContext";
import { getLocalizedProduct } from "@features/content/i18n";
import { createQrAccessTicket, saveQrAccessGrant } from "@features/qr/services/qrAccessSession";
import { getQrRecord } from "@features/qr/services/qrRegistry";
import { getProductBySlug as getSeedProductBySlug, type ProductId, type SenovaProduct } from "@features/products/data/products";
import { ProvenanceMap } from "@features/trace/components/ProvenanceMap";
import {
  activateMockUnit,
  findMockUnitRecord,
  getMockBatchTrace,
  getMockUnitTrace,
} from "@features/trace/data/petalPackTraceMock";
import type {
  BatchTrace,
  TraceDocumentItem,
  TraceProof,
  TraceTimelineItem,
  UnitTrace,
  VerificationStatus,
} from "@features/trace/types";
import { trackEvent } from "@shared/analytics/analytics";
import { canUseDevFixtures, hasApiBaseUrl, isTraceSimulationEnabled } from "@shared/api/config";
import { activateUnit, getBatchTrace, getUnitTrace, recordUnitScan, TraceApiError } from "@shared/api/trace";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import styles from "./TracePage.module.css";

const STATUS_COPY: Record<Language, Record<VerificationStatus, { label: string; body: string; crest: "success" | "warning" | "danger" }>> = {
  vi: {
    "not-distributed": {
      label: "Chưa phát hành bán lẻ",
      body: "Mã định danh này đã được khởi tạo trong hệ thống xưởng nhưng chưa xác nhận xuất kho phân phối. Nếu bạn đang cầm sản phẩm vật lý, vui lòng gửi yêu cầu đối chiếu.",
      crest: "warning",
    },
    "valid-unactivated": {
      label: "Đơn vị hợp lệ · Chưa kích hoạt tem",
      body: "Mã định danh thuộc lô chế tác chính thức của Senova và sẵn sàng mở lớp niêm phong để xác thực quyền sở hữu lần đầu.",
      crest: "success",
    },
    activated: {
      label: "Đã xác thực tem niêm phong",
      body: "Mã bí mật dưới tem niêm phong đã được đối chiếu khớp trên hệ thống. Nếu chính bạn là người mở hộp, sản phẩm đang ở trạng thái xác thực hoàn chỉnh.",
      crest: "success",
    },
    recheck: {
      label: "Đang đối chiếu bổ sung",
      body: "Hệ thống ghi nhận thêm lượt truy cập cần rà soát nhật ký. Trạng thái này không tự kết luận sản phẩm vật lý là không chính hãng.",
      crest: "warning",
    },
    suspicious: {
      label: "Cảnh báo tần suất bất thường",
      body: "Mã được truy cập trên nhiều thiết bị hoặc ngoài quy luật thông thường. Vui lòng kiểm tra tình trạng tem vật lý và liên hệ bộ phận Kiểm soát Chất lượng Senova.",
      crest: "warning",
    },
    compromised: {
      label: "Mã xác thực bị lạm dụng",
      body: "Mã xác thực này đã bị sao chép hoặc lạm dụng ngoài luồng phân phối. Vui lòng tạm ngưng sử dụng và gửi yêu cầu đối chiếu trực tiếp tới Senova.",
      crest: "danger",
    },
    recalled: {
      label: "Thuộc diện thu hồi chất lượng",
      body: "Không sử dụng sản phẩm thuộc lô này. Vui lòng liên hệ Senova Concierge để được hướng dẫn thu hồi và đổi sản phẩm mới.",
      crest: "danger",
    },
    invalid: {
      label: "Mã định danh đã hủy",
      body: "Mã này đã bị hủy có kiểm soát trước khi xuất xưởng và không có giá trị lưu hành thương mại.",
      crest: "danger",
    },
  },
  en: {
    "not-distributed": {
      label: "Not released for retail",
      body: "This unit identifier exists in atelier records but has not been marked distributed. If you hold a physical box, please request a verification review.",
      crest: "warning",
    },
    "valid-unactivated": {
      label: "Authentic unit · Unactivated seal",
      body: "This identifier belongs to an approved Senova production batch and is ready for one-time security seal activation.",
      crest: "success",
    },
    activated: {
      label: "Security seal verified",
      body: "The secret code beneath the seal was cryptographically verified. If you opened the package yourself, this is the expected authentic state.",
      crest: "success",
    },
    recheck: {
      label: "Under supplementary review",
      body: "Additional scan patterns are being reviewed. This status alone does not indicate an inauthentic physical product.",
      crest: "warning",
    },
    suspicious: {
      label: "Unusual scan pattern",
      body: "Multi-device or unusual timing signals were detected. Please inspect the physical seal and contact Senova Quality Control.",
      crest: "warning",
    },
    compromised: {
      label: "Verification code misused",
      body: "This code has been confirmed misused outside authorized channels. Hold off consumption and contact Senova support.",
      crest: "danger",
    },
    recalled: {
      label: "Batch quality recall",
      body: "Do not consume this product. Contact Senova Concierge for immediate recall and replacement assistance.",
      crest: "danger",
    },
    invalid: {
      label: "Voided identifier",
      body: "This identifier was voided prior to warehouse release and is no longer valid.",
      crest: "danger",
    },
  },
};

const DETAIL_KEY_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    lotusRegion: "Vùng đầm sen nguyên liệu",
    lotusSubregion: "Tiểu vùng thổ nhưỡng sen",
    teaRegion: "Vùng trà xanh nền",
    teaSubregion: "Tiểu vùng cao nguyên trà",
    teaType: "Cấu trúc dòng trà",
    processingMethod: "Phương pháp ướp & định hương",
    harvestSeason: "Mùa vụ thu hái",
    facility: "Cơ sở hoàn thiện & đóng gói",
    distributionRegion: "Thị trường mở bán & giao nhận",
    retailChannel: "Kênh phân phối tại TP.HCM",
    retailPointHcm: "Điểm phân phối đơn vị (TP.HCM)",
    netWeight: "Quy cách & định lượng",
    qualityStandard: "Tiêu chuẩn áp dụng",
    note: "Ghi chú kiểm định",
    method: "Kỹ thuật áp dụng",
    targetTemperatureC: "Nhiệt độ kiểm soát (°C)",
    durationHours: "Thời gian xử lý (giờ)",
    measuredMoisturePercent: "Độ ẩm thành phẩm (%)",
  },
  en: {
    lotusRegion: "Lotus harvest wetland",
    lotusSubregion: "Lotus wetland subregion",
    teaRegion: "Base green tea terroir",
    teaSubregion: "Highland tea subregion",
    teaType: "Tea composition",
    processingMethod: "Scenting & aroma-locking method",
    harvestSeason: "Harvest season",
    facility: "Finishing & sealing atelier",
    distributionRegion: "Retail & fulfillment market",
    retailChannel: "Ho Chi Minh City retail channel",
    retailPointHcm: "Unit retail point (HCMC)",
    netWeight: "Pack specification",
    qualityStandard: "Applied standard",
    note: "Quality control note",
    method: "Craft method",
    targetTemperatureC: "Target temperature (°C)",
    durationHours: "Duration (hours)",
    measuredMoisturePercent: "Measured moisture (%)",
  },
};

const PRODUCT_PACK_SPECS: Record<Language, Record<string, { spec: string; craftMethod: string; packaging: string }>> = {
  vi: {
    "petal-pack": {
      spec: "01 búp sen An Giang sấy khô nguyên bông + túi lọc trà xanh Lâm Đồng / gói định lượng đơn",
      craftMethod: "Đặt phần trà xanh Lâm Đồng trong lòng búp sen An Giang hàm tiếu, sấy khô nguyên búp giữ hương nhiệt độ thấp (42–45°C)",
      packaging: "Màng ghép ngăn ẩm – cản sáng đa lớp, khay bảo vệ búp sen & túi lọc an toàn tiếp xúc thực phẩm",
    },
    classic: {
      spec: "Trà xanh Lâm Đồng ướp hương sen An Giang theo hộp túi lọc định lượng tiêu chuẩn",
      craftMethod: "Sao suốt trà xanh cao nguyên Lâm Đồng, ủ hương sen tự nhiên An Giang và ổn định độ ẩm < 5%",
      packaging: "Hộp bảo quản kín khí hai lớp chống ẩm và oxy hóa hương tự nhiên",
    },
    "gift-set": {
      spec: "Bộ sưu tập hộp quà trà xanh Lâm Đồng & búp sen sấy khô An Giang theo mùa vụ",
      craftMethod: "Tuyển chọn từ các mẻ chế tác đầu vụ đạt điểm cảm quan cao nhất của Senova Atelier",
      packaging: "Hộp cứng thủ công kèm lớp bao niêm phong bảo quản hương chuyên biệt",
    },
  },
  en: {
    "petal-pack": {
      spec: "01 whole dried An Giang lotus bud + Lam Dong green tea filter / single-ritual pack",
      craftMethod: "Lam Dong green tea nestled inside a whole An Giang lotus bud with low-temperature whole-bud drying (42–45°C)",
      packaging: "Multi-layer moisture/light barrier pouch, protective bud tray & food-grade inner filter",
    },
    classic: {
      spec: "Portioned Lam Dong green tea scented with natural An Giang lotus",
      craftMethod: "Highland Lam Dong green tea base infused with natural An Giang lotus aroma, stabilized below 5% moisture",
      packaging: "Dual-seal airtight canister protecting volatile natural floral oils",
    },
    "gift-set": {
      spec: "Curated seasonal luxury lotus tea presentation box",
      craftMethod: "Selected from peak-harvest small batches passing 3-stage sensory cupping",
      packaging: "Hand-finished presentation case with individual aroma-sealed pouches",
    },
  },
};

type ResolvedRecord =
  | { kind: "unit"; data: UnitTrace }
  | { kind: "batch"; data: BatchTrace }
  | { kind: "pilot-qr"; batchCode: string; productSlug: string; productName: string; contentVersion: string };

function formatKeyLabel(key: string, language: Language) {
  return (
    DETAIL_KEY_LABELS[language][key] ??
    key
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/_/g, " ")
      .replace(/^\w/, (ch) => ch.toUpperCase())
  );
}

function computeRecommendedBestBefore(
  bestBefore: string | null | undefined,
  packagedAt: string | null | undefined,
  productionDate: string | null | undefined,
  localeTag: string,
  language: Language,
): { primary: string; sub: string } {
  if (bestBefore) {
    return {
      primary: new Date(bestBefore).toLocaleDateString(localeTag),
      sub: language === "vi" ? "Hạn công bố của lô" : "Declared batch expiry",
    };
  }
  const anchorIso = packagedAt || productionDate;
  if (anchorIso) {
    const dt = new Date(anchorIso);
    if (!Number.isNaN(dt.getTime())) {
      dt.setFullYear(dt.getFullYear() + 1);
      return {
        primary: dt.toLocaleDateString(localeTag),
        sub: language === "vi" ? "12 tháng từ ngày đóng gói" : "12 months from packaging",
      };
    }
  }
  return {
    primary: language === "vi" ? "12 tháng" : "12 months",
    sub: language === "vi" ? "Đối chiếu ngày in trên bao bì" : "Check date printed on pack",
  };
}

function formatBrewingSummary(product: SenovaProduct | undefined, language: Language): string {
  const b = product?.brewing;
  if (!b) {
    return language === "vi"
      ? "220 ml nước tinh khiết · 85°C · ủ tĩnh 3 phút"
      : "220 ml purified water · 85°C · 3 min quiet infusion";
  }
  const vol = b.waterVolume ? `${b.waterVolume.min}–${b.waterVolume.max} ml` : "220 ml";
  const temp = b.waterTemperature ? `${b.waterTemperature.min}–${b.waterTemperature.max}°C` : "85°C";
  const time = b.steepingTime
    ? `${b.steepingTime.min === b.steepingTime.max ? b.steepingTime.max : `${b.steepingTime.min}–${b.steepingTime.max}`} ${b.steepingTime.unit === "minute" ? (language === "vi" ? "phút" : "min") : "s"}`
    : "3 min";
  return `${vol} · ${temp} · ${language === "vi" ? "ủ" : "steep"} ${time}`;
}

export default function TracePage({ publicCode }: { publicCode: string }) {
  const normalizedCode = useMemo(() => decodeURIComponent(publicCode).trim().toUpperCase(), [publicCode]);
  return <TracePageContent key={normalizedCode} normalizedCode={normalizedCode} />;
}

function TracePageContent({ normalizedCode }: { normalizedCode: string }) {
  const { language } = useLanguage();
  const { navigate } = useRouter();
  const localeTag = language === "vi" ? "vi-VN" : "en-US";
  const ui = language === "vi"
    ? {
        dossierEyebrow: "Senova Provenance Dossier · Hồ sơ bảo chứng nguồn gốc",
        domainSeal: "Xác thực tại senova.vn · Chuẩn truy xuất TCVN 12850",
        lookupTitle: "Kiểm tra nguồn gốc & xác thực sản phẩm",
        lookupLead: "Nhập mã định danh công khai trên tem niêm phong hoặc mã lô chế tác trên bao bì để mở hồ sơ thổ nhưỡng, bản đồ chuỗi cung ứng, nhật ký ủ hương và chứng thư mã băm bất biến.",
        lookupPlaceholder: "Nhập mã tem hoặc mã lô (VD: U7K9M4C8Q2 hoặc PP-2601-A)",
        lookupAction: "Tra cứu mã",
        lookupOther: "Tra cứu mã khác",
        notFound: "Không tìm thấy hồ sơ truy xuất hoặc mã lô công khai tương ứng.",
        networkError: "Không thể kết nối máy chủ bảo chứng lúc này. Hệ thống chưa kết luận mã không hợp lệ.",
        retry: "Thử lại",
        viewProducts: "Khám phá bộ sưu tập",
        loading: "Đang đối chiếu hồ sơ truy xuất và bằng chứng dữ liệu…",
        recallHeading: "Thông báo thu hồi chất lượng khẩn cấp",
        riskHeading: "Lưu ý đối chiếu an toàn mã định danh",
        metricCode: "Mã định danh",
        metricBatch: "Lô chế tác",
        metricCrafted: "Ngày chế tác",
        metricPacked: "Đóng gói & niêm phong",
        metricBestBefore: "Thưởng thức tốt nhất",
        updating: "Đang cập nhật",
        openExperience: "Mở Liên Trà Hoà Thức",
        jumpCertificate: "Chứng thư sổ cái",
        contactSupport: "Yêu cầu đối chiếu mã",
        plaqueProducer: "Đơn vị chịu trách nhiệm",
        plaqueProducerVal: "Calmora · Senova Tea Atelier (Việt Nam)",
        plaquePurity: "Cam kết nguyên bản",
        plaquePurityVal: "100% hương sen tự nhiên · 0% hương liệu tổng hợp",
        plaqueLedger: "Bảo chứng dữ liệu",
        batchCrest: "Hồ sơ định danh lô đã phê duyệt",
        pilotCrest: "Hồ sơ lô trải nghiệm QR · Bản thử nghiệm",
        sec1Eyebrow: "01 · Thành phần & Cấu trúc chế tác",
        sec1Title: "Hồ sơ nguyên liệu & định lượng công bố",
        sec2Eyebrow: "02 · Kiểm định, Bảo quản & Nghi thức pha",
        sec2Title: "Tiêu chuẩn chất lượng & hướng dẫn thưởng thức",
        specLine: "Dòng sản phẩm & Vai trò",
        specPack: "Quy cách định lượng",
        specCraft: "Kỹ thuật ướp & giữ hương",
        specPackaging: "Vật liệu bao bì bảo quản",
        specOriginCountry: "Xuất xứ & Chế tác",
        specOriginCountryVal: "Việt Nam · Thu hái & hoàn thiện nội địa theo mẻ nhỏ",
        qaMoisture: "Chỉ tiêu độ ẩm khô",
        qaMoistureVal: "≤ 5.0% (kiểm soát vi sinh & ổn định tầng hương tự nhiên)",
        qaSensory: "Kiểm định cảm quan xuất xưởng",
        qaSensoryVal: "Sắc nước trong ánh vàng xanh · Hương sen thanh đầu mũi · Hậu ngọt êm",
        qaSafety: "Chỉ tiêu an toàn thực phẩm",
        qaSafetyVal: "Không phẩm màu · Không chất bảo quản · Không hương liệu hóa học",
        qaBrewing: "Thông số pha khuyến nghị",
        qaStorage: "Điều kiện bảo quản tiêu chuẩn",
        qaStorageVal: "Nơi khô mát (18–25°C), độ ẩm môi trường < 65%, tránh ánh nắng trực tiếp; sử dụng ngay sau khi mở lớp bao.",
        timelineEyebrow: "03 · Nhật ký chế tác & Điểm kiểm soát tới hạn",
        timelineTitle: "Chuỗi sự kiện sản xuất đã ký duyệt",
        timelineCountUnit: "mốc ghi nhận",
        emptyTimeline: "Nhật ký từng công đoạn của lô này đang được đồng bộ từ xưởng chế tác.",
        actorDefault: "Senova Craft & QA Atelier",
        activationEyebrow: "04 · Xác thực vật lý một lần",
        activationTitle: "Kích hoạt mã bí mật dưới tem niêm phong",
        activationText: "Tách nhẹ lớp tem niêm phong trên hộp sản phẩm và nhập dãy mã bí mật bên dưới để xác nhận mở hộp lần đầu.",
        sealConfirm: "Tôi xác nhận đã trực tiếp tách lớp tem niêm phong trên hộp sản phẩm vật lý.",
        sealRequired: "Vui lòng đánh dấu xác nhận đã mở tem niêm phong trước khi kích hoạt.",
        secretLabel: "Mã bí mật dưới lớp tem",
        privacyNote: "Mã bí mật chỉ truyền qua kết nối mã hóa một lần để đối chiếu HMAC-SHA256 và bị xóa khỏi bộ nhớ thiết bị ngay lập tức.",
        verifying: "Đang đối chiếu mật mã…",
        verifyBtn: "Xác minh & Kích hoạt tem",
        invalidSecret: "Mã bí mật không khớp. Vui lòng kiểm tra lại các ký tự bên dưới lớp phủ niêm phong.",
        rateLimited: "Tần suất thử vượt ngưỡng an toàn. Vui lòng chờ ít phút trước khi thử lại.",
        activateFailed: "Chưa thể hoàn tất kích hoạt lúc này.",
        activatedBanner: "Xác thực thành công — Đơn vị sản phẩm đã được ghi nhận mở niêm phong lần đầu.",
        alreadyActivatedBanner: "Mã bí mật hợp lệ — Đơn vị sản phẩm này đã được kích hoạt trước đó.",
        activatedCardTitle: "Đơn vị đã hoàn tất xác thực niêm phong",
        activatedAtLabel: "Thời điểm kích hoạt lần đầu",
        tierEyebrow: "04 · Cơ chế định danh hai tầng của Senova",
        tierTitle: "Phân biệt Hồ sơ Lô & Tem Niêm phong Đơn vị",
        tierBody: "Bạn đang xem Hồ sơ Truy xuất theo Lô (Batch Dossier) — minh bạch toàn bộ vùng nguyên liệu, quy trình ủ sấy và bằng chứng băm của mẻ sản xuất. Với các hộp thương mại có dán tem chống giả hai lớp, bạn có thể nhập mã đơn vị 12 ký tự trên tem bên dưới để xác thực vật lý từng hộp riêng lẻ.",
        certEyebrow: "05 · Chứng thư toàn vẹn dữ liệu sổ cái",
        certTitle: "Bằng chứng mã băm bất biến (Cryptographic Proof)",
        certVerified: "VERIFIED · KHỚP MÃ BĂM SỔ CÁI",
        certPending: "PENDING · ĐANG ĐỒNG BỘ SỔ CÁI",
        certExplain: "Mỗi khi lô sản xuất được QA phê duyệt hoặc đơn vị được kích hoạt, Senova chuẩn hóa toàn bộ sự kiện & chứng từ thành gói dữ liệu chuẩn trace-bundle-v1 và neo mã băm SHA-256 lên sổ cái/smart contract TraceAnchor. Bất kỳ chỉnh sửa hậu kỳ nào dù chỉ 1 ký tự đều làm lệch mã băm này.",
        networkLabel: "Mạng sổ cái",
        schemaLabel: "Chuẩn đóng gói",
        revisionLabel: "Phiên bản hồ sơ",
        rootHashLabel: "Anchored Root Hash (SHA-256)",
        txIdLabel: "Mã biên nhận giao dịch (Transaction / Anchor ID)",
        docsHeading: "Chứng từ & Biên bản Kiểm định Đính kèm Lô",
        defaultDocNote: "Biên bản kiểm định cảm quan & độ ẩm nội bộ Senova QA đã được gộp trong gói dữ liệu lô.",
        copy: "Sao chép",
        copied: "Đã chép",
        mobTabIngredients: "Nguyên liệu",
        mobTabQuality: "Chất lượng & Pha",
        mobTabTimeline: "Nhật ký lô",
      }
    : {
        dossierEyebrow: "Senova Provenance Dossier · Origin & Authenticity Record",
        domainSeal: "Verified on senova.vn · TCVN 12850 Traceability Standard",
        lookupTitle: "Verify product provenance & authenticity",
        lookupLead: "Enter the public code printed on the security seal or the batch code on packaging to inspect terroir origins, supply-chain cartography, scenting milestones and cryptographic ledger proof.",
        lookupPlaceholder: "Enter unit or batch code (e.g. U7K9M4C8Q2 or PP-2601-A)",
        lookupAction: "Inspect dossier",
        lookupOther: "Inspect another code",
        notFound: "No public unit or batch traceability dossier matched this code.",
        networkError: "Unable to reach the provenance server right now. This does not mean your code is invalid.",
        retry: "Retry",
        viewProducts: "Explore collection",
        loading: "Checking traceability record and data proof…",
        recallHeading: "Urgent Batch Quality Recall Notice",
        riskHeading: "Identifier Security Review Notice",
        metricCode: "Unit Identifier",
        metricBatch: "Production Batch",
        metricCrafted: "Crafted Date",
        metricPacked: "Packaged & Sealed",
        metricBestBefore: "Best Enjoyed Before",
        updating: "Updating",
        openExperience: "Open Liên Trà Hoà Thức",
        jumpCertificate: "Ledger certificate",
        contactSupport: "Request code review",
        plaqueProducer: "Responsible Atelier",
        plaqueProducerVal: "Calmora · Senova Tea Atelier (Vietnam)",
        plaquePurity: "Purity Pledge",
        plaquePurityVal: "100% natural lotus scenting · 0% synthetic fragrance",
        plaqueLedger: "Data Integrity",
        batchCrest: "Approved Batch Provenance Dossier",
        pilotCrest: "Pilot QR Batch Dossier · Trial Edition",
        sec1Eyebrow: "01 · Botanical Composition & Craft",
        sec1Title: "Declared ingredients & pack architecture",
        sec2Eyebrow: "02 · Quality Release, Storage & Infusion",
        sec2Title: "Quality benchmarks & brewing guidance",
        specLine: "Collection Line & Role",
        specPack: "Pack Specification",
        specCraft: "Scenting & Aroma Locking",
        specPackaging: "Barrier & Filter Materials",
        specOriginCountry: "Country of Origin",
        specOriginCountryVal: "Vietnam · Small-batch domestic harvest & finishing",
        qaMoisture: "Dry Moisture Benchmark",
        qaMoistureVal: "≤ 5.0% (microbial stability & volatile aroma preservation)",
        qaSensory: "Release Sensory Cupping",
        qaSensoryVal: "Clear jade-gold liquor · pure top-note lotus · lingering sweet finish",
        qaSafety: "Clean-Label Assurance",
        qaSafetyVal: "No artificial colorants · No preservatives · No synthetic scenting",
        qaBrewing: "Recommended Infusion",
        qaStorage: "Storage Conditions",
        qaStorageVal: "Store in a cool, dry place (18–25°C, RH < 65%) away from sunlight; brew immediately upon unsealing.",
        timelineEyebrow: "03 · Chronological Craft & Critical Control Ledger",
        timelineTitle: "Approved production milestones",
        timelineCountUnit: "recorded milestones",
        emptyTimeline: "Detailed craft milestones for this batch are being synchronized from the atelier.",
        actorDefault: "Senova Craft & QA Atelier",
        activationEyebrow: "04 · One-Time Physical Seal Verification",
        activationTitle: "Activate secret code beneath security seal",
        activationText: "Gently peel the tamper-evident security seal on your box and enter the secret code below to record first-time opening.",
        sealConfirm: "I confirm I personally peeled the security seal on the physical product package.",
        sealRequired: "Please confirm you opened the physical security seal before activating.",
        secretLabel: "Secret code beneath seal",
        privacyNote: "Submitted once over encrypted transport for HMAC-SHA256 verification and wiped immediately from device memory.",
        verifying: "Verifying signature…",
        verifyBtn: "Verify & Activate Seal",
        invalidSecret: "Secret code mismatch. Re-check the characters beneath the tamper-evident seal.",
        rateLimited: "Too many attempts in a short window. Please wait a few minutes and try again.",
        activateFailed: "Activation could not be completed at this moment.",
        activatedBanner: "Seal verified — First-time physical activation is now recorded.",
        alreadyActivatedBanner: "Valid secret code — This unit was previously activated.",
        activatedCardTitle: "Unit security seal verified",
        activatedAtLabel: "First activated at",
        tierEyebrow: "04 · Two-Tier Provenance Architecture",
        tierTitle: "Batch Dossier vs. Unit Security Seal",
        tierBody: "You are viewing a Batch Provenance Dossier — documenting harvest terroir, craft milestones and batch hash proof. For retail packs equipped with a dual-layer tamper seal, enter the 12-character unit code below to verify individual pack seal status.",
        certEyebrow: "05 · Ledger Data Integrity Certificate",
        certTitle: "Immutable Cryptographic Hash Proof",
        certVerified: "VERIFIED · MATCHES ANCHORED ROOT HASH",
        certPending: "PENDING · AWAITING LEDGER SYNCHRONIZATION",
        certExplain: "Whenever a batch passes QA or a unit seal is activated, Senova serializes all approved events and certificates into canonical trace-bundle-v1 format and anchors its SHA-256 root hash to the ledger / TraceAnchor smart contract.",
        networkLabel: "Ledger Network",
        schemaLabel: "Bundle Schema",
        revisionLabel: "Dossier Revision",
        rootHashLabel: "Anchored Root Hash (SHA-256)",
        txIdLabel: "Transaction / Anchor Receipt ID",
        docsHeading: "Attached Quality & Laboratory Attestations",
        defaultDocNote: "Senova QA sensory cupping & moisture release records are sealed within this batch bundle.",
        copy: "Copy",
        copied: "Copied",
        mobTabIngredients: "Ingredients",
        mobTabQuality: "Quality & Brew",
        mobTabTimeline: "Craft Log",
      };

  const [record, setRecord] = useState<ResolvedRecord | null>(null);
  const [lookupInput, setLookupInput] = useState("");
  const [secret, setSecret] = useState("");
  const [sealOpened, setSealOpened] = useState(false);
  const [error, setError] = useState("");
  const [errorKind, setErrorKind] = useState<"not-found" | "network" | "none">("none");
  const [activationError, setActivationError] = useState("");
  const [activationNotice, setActivationNotice] = useState("");
  const [resolvedNonce, setResolvedNonce] = useState(-1);
  const [activating, setActivating] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [mobileSection, setMobileSection] = useState<"ingredients" | "quality" | "timeline">("ingredients");
  const statusHeadingRef = useRef<HTMLHeadingElement>(null);
  const loading = Boolean(normalizedCode) && resolvedNonce !== reloadNonce;

  const resolveFallbackDossier = useCallback((code: string): ResolvedRecord | null => {
    const mockUnit = getMockUnitTrace(code, language);
    if (mockUnit) {
      trackEvent({
        eventName: "trace_page_view",
        productSlug: mockUnit.product.slug as ProductId,
        batchCode: mockUnit.batch.batchCode,
        status: mockUnit.verification.status,
      });
      return { kind: "unit", data: mockUnit };
    }
    const mockBatch = getMockBatchTrace(code, language);
    if (mockBatch) {
      trackEvent({
        eventName: "trace_page_view",
        productSlug: mockBatch.productSlug as ProductId,
        batchCode: mockBatch.batchCode,
        status: `batch:${mockBatch.status}`,
      });
      return { kind: "batch", data: mockBatch };
    }
    const qrFallback = getQrRecord(code);
    if (qrFallback) {
      const seedProduct = getSeedProductBySlug(qrFallback.productSlug);
      return {
        kind: "pilot-qr",
        batchCode: qrFallback.batchCode ?? qrFallback.code,
        productSlug: qrFallback.productSlug,
        productName: seedProduct?.name ?? qrFallback.productSlug,
        contentVersion: qrFallback.contentVersion,
      };
    }
    return null;
  }, [language]);

  const fetchTraceRecord = useCallback(async (code: string): Promise<{
    nextRecord: ResolvedRecord | null;
    nextError: string;
    nextErrorKind: "not-found" | "network" | "none";
  }> => {
    if (!hasApiBaseUrl() || canUseDevFixtures()) {
      const localRecord = resolveFallbackDossier(code);
      if (localRecord) {
        return { nextRecord: localRecord, nextError: "", nextErrorKind: "none" };
      }
      return { nextRecord: null, nextError: ui.notFound, nextErrorKind: "not-found" };
    }

    try {
      const unitValue = await getUnitTrace(code);
      trackEvent({
        eventName: "trace_page_view",
        productSlug: unitValue.product.slug as ProductId,
        batchCode: unitValue.batch.batchCode,
        status: unitValue.verification.status,
      });
      void recordUnitScan(code).catch(() => undefined);
      return { nextRecord: { kind: "unit", data: unitValue }, nextError: "", nextErrorKind: "none" };
    } catch (unitReason: unknown) {
      if (unitReason instanceof TraceApiError && (unitReason.code === "NETWORK_ERROR" || unitReason.status >= 500)) {
        const localRecord = isTraceSimulationEnabled() ? resolveFallbackDossier(code) : null;
        if (localRecord) {
          return { nextRecord: localRecord, nextError: "", nextErrorKind: "none" };
        }
        return { nextRecord: null, nextError: ui.networkError, nextErrorKind: "network" };
      }
      try {
        const batchValue = await getBatchTrace(code);
        trackEvent({
          eventName: "trace_page_view",
          productSlug: batchValue.productSlug as ProductId,
          batchCode: batchValue.batchCode,
          status: `batch:${batchValue.status}`,
        });
        return { nextRecord: { kind: "batch", data: batchValue }, nextError: "", nextErrorKind: "none" };
      } catch (batchReason: unknown) {
        const localRecord = isTraceSimulationEnabled() ? resolveFallbackDossier(code) : null;
        if (localRecord) {
          return { nextRecord: localRecord, nextError: "", nextErrorKind: "none" };
        }
        if (batchReason instanceof TraceApiError && batchReason.code === "NETWORK_ERROR") {
          return { nextRecord: null, nextError: ui.networkError, nextErrorKind: "network" };
        }
        return { nextRecord: null, nextError: ui.notFound, nextErrorKind: "not-found" };
      }
    }
  }, [resolveFallbackDossier, ui.networkError, ui.notFound]);

  useEffect(() => {
    if (!normalizedCode) return;
    let current = true;
    const targetNonce = reloadNonce;
    void fetchTraceRecord(normalizedCode).then(({ nextRecord, nextError, nextErrorKind }) => {
      if (!current) return;
      setRecord(nextRecord);
      setError(nextError);
      setErrorKind(nextErrorKind);
      setResolvedNonce(targetNonce);
    });
    return () => {
      current = false;
    };
  }, [fetchTraceRecord, normalizedCode, reloadNonce]);

  function handleLookupSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/trace/${encodeURIComponent(cleaned)}`);
  }

  async function handleActivate(event: FormEvent) {
    event.preventDefault();
    if (record?.kind !== "unit") return;
    if (!sealOpened) {
      setActivationError(ui.sealRequired);
      return;
    }
    const submittedSecret = secret;
    setSecret("");
    setActivationError("");
    setActivationNotice("");
    setActivating(true);
    trackEvent({
      eventName: "trace_activation_start",
      productSlug: record.data.product.slug as ProductId,
      batchCode: record.data.batch.batchCode,
    });
    try {
      let result: Awaited<ReturnType<typeof activateUnit>>;
      let refreshed: UnitTrace;
      if (!hasApiBaseUrl() || canUseDevFixtures()) {
        result = activateMockUnit(normalizedCode, submittedSecret);
        const mockRefreshed = getMockUnitTrace(normalizedCode, language);
        if (!mockRefreshed) throw new TraceApiError("TRACE_UNIT_NOT_FOUND", ui.notFound, 404);
        refreshed = mockRefreshed;
      } else {
        try {
          result = await activateUnit(normalizedCode, submittedSecret);
          refreshed = await getUnitTrace(normalizedCode);
        } catch (apiReason: unknown) {
          const canUseLocalMock =
            isTraceSimulationEnabled() &&
            apiReason instanceof TraceApiError &&
            (apiReason.code === "NETWORK_ERROR" ||
              apiReason.status === 404 ||
              apiReason.status >= 500 ||
              apiReason.code === "TRACE_API_ERROR") &&
            Boolean(getMockUnitTrace(normalizedCode, language));
          if (!canUseLocalMock) throw apiReason;
          result = activateMockUnit(normalizedCode, submittedSecret);
          refreshed = getMockUnitTrace(normalizedCode, language)!;
        }
      }
      setRecord({ kind: "unit", data: refreshed });
      setActivationNotice(result.result === "already-activated" ? ui.alreadyActivatedBanner : ui.activatedBanner);
      trackEvent({
        eventName: result.result === "already-activated" ? "trace_activation_already_used" : "trace_activation_success",
        productSlug: refreshed.product.slug as ProductId,
        batchCode: refreshed.batch.batchCode,
        status: refreshed.verification.status,
      });
      window.setTimeout(() => statusHeadingRef.current?.focus(), 50);
    } catch (reason: unknown) {
      if (reason instanceof TraceApiError && reason.code === "SECRET_CODE_INVALID") {
        setActivationError(ui.invalidSecret);
        trackEvent({ eventName: "trace_activation_invalid", batchCode: record.data.batch.batchCode });
      } else if (reason instanceof TraceApiError && (reason.status === 429 || reason.code === "ACTIVATION_RATE_LIMITED")) {
        setActivationError(ui.rateLimited);
      } else {
        setActivationError(reason instanceof Error ? reason.message : ui.activateFailed);
      }
    } finally {
      setActivating(false);
    }
  }

  async function copyValue(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  if (!normalizedCode) {
    const simCards = language === "vi"
      ? [
          {
            code: "U7K9M4C8Q2",
            tag: "Tem đơn vị · Chưa bóc tem",
            title: "Hộp 3 búp tại Tasting Space Quận 1, TP.HCM",
            body: "Búp sen sấy khô nguyên bông An Giang + Trà xanh Lâm Đồng. Sẵn sàng thử nghiệm kích hoạt niêm phong lần đầu.",
            secret: "SENV-2601-HCM9",
            qrHref: "/q/U7K9M4C8Q2",
          },
          {
            code: "PP2612SG9H5Q",
            tag: "Tem đơn vị · Boutique TP.HCM",
            title: "Hộp 9 búp tại Cultural Boutique Thảo Điền, TP.HCM",
            body: "Lô mùa lễ hội PP-2612-HCM01 phân phối xe mát nội thành TP. Thủ Đức – TP.HCM.",
            secret: "SENV-2612-TD09",
            qrHref: "/q/PP2612SG9H5Q",
          },
          {
            code: "PP26HCM2B9M4",
            tag: "Tem đơn vị · Đã xác thực",
            title: "Hộp đã mở tem xác thực tại P. Bến Nghé, Quận 1",
            body: "Minh họa trạng thái đơn vị đã được khách hàng đầu tiên đối chiếu HMAC-SHA256 thành công.",
            secret: null,
            qrHref: "/q/PP26HCM2B9M4",
          },
          {
            code: "PP-2601-A",
            tag: "Hồ sơ lô · SEN-PET-03",
            title: "Lô phát hành giới hạn TP.HCM (Hộp 3 búp)",
            body: "7 mốc hành trình từ Bảo Lộc – Cầu Đất (Lâm Đồng) & Sông Hậu (An Giang) hội tụ về xưởng TP.HCM.",
            secret: null,
            qrHref: "/q/PP-2601-A",
          },
          {
            code: "PP-2612-HCM01",
            tag: "Hồ sơ lô · SEN-PET-09",
            title: "Lô Boutique & Tasting TP.HCM (Hộp 9 búp)",
            body: "Phân phối Quận 1, Quận 3, Thảo Điền & Phú Mỹ Hưng Quận 7 · Điểm cảm quan QA 94/100.",
            secret: null,
            qrHref: "/q/PP-2612-HCM01",
          },
          {
            code: "PP26HCM4X8V3",
            tag: "Chống giả · Cảnh báo rủi ro",
            title: "Mô phỏng cảnh báo quét bất thường đa thiết bị",
            body: "Kiểm thử cơ chế phát hiện mã bị quét/nhập sai vượt ngưỡng an toàn trên kênh bán lẻ TP.HCM.",
            secret: null,
            qrHref: "/q/PP26HCM4X8V3",
          },
        ]
      : [
          {
            code: "U7K9M4C8Q2",
            tag: "Unit Seal · Unactivated",
            title: "3-Bud Box at District 1 Tasting Space, HCMC",
            body: "Whole dried An Giang lotus bud + Lam Dong green tea. Ready for live one-time seal activation.",
            secret: "SENV-2601-HCM9",
            qrHref: "/q/U7K9M4C8Q2",
          },
          {
            code: "PP2612SG9H5Q",
            tag: "Unit Seal · HCMC Boutique",
            title: "9-Bud Box at Thao Dien Cultural Boutique, HCMC",
            body: "Seasonal batch PP-2612-HCM01 delivered via climate-controlled transit in Ho Chi Minh City.",
            secret: "SENV-2612-TD09",
            qrHref: "/q/PP2612SG9H5Q",
          },
          {
            code: "PP26HCM2B9M4",
            tag: "Unit Seal · Verified",
            title: "Activated Box in Ben Nghe Ward, District 1, HCMC",
            body: "Demonstrates post-activation state after first-owner HMAC-SHA256 verification.",
            secret: null,
            qrHref: "/q/PP26HCM2B9M4",
          },
          {
            code: "PP-2601-A",
            tag: "Batch Dossier · SEN-PET-03",
            title: "HCMC Limited Release Batch (3-Bud Box)",
            body: "7 signed milestones converging from Lam Dong Highlands & An Giang Wetlands to HCMC Atelier.",
            secret: null,
            qrHref: "/q/PP-2601-A",
          },
          {
            code: "PP-2612-HCM01",
            tag: "Batch Dossier · SEN-PET-09",
            title: "HCMC Boutique & Hosting Batch (9-Bud Box)",
            body: "Distributed across District 1, District 3, Thao Dien & Phu My Hung · QA score 94/100.",
            secret: null,
            qrHref: "/q/PP-2612-HCM01",
          },
          {
            code: "PP26HCM4X8V3",
            tag: "Anti-Abuse · Anomaly Alert",
            title: "Multi-device unusual scan frequency simulation",
            body: "Demonstrates automated risk flagging when a code exhibits abnormal scan bursts.",
            secret: null,
            qrHref: "/q/PP26HCM4X8V3",
          },
        ];

    return (
      <main className={styles.page}>
        <section className={styles.heroSection}>
          <div className={styles.heroInner}>
            <p className={styles.goldEyebrow}>{ui.dossierEyebrow}</p>
            <div className={styles.badgeRow}>
              <span className={styles.domainSeal}><Lock size={12} aria-hidden="true" /> {ui.domainSeal}</span>
            </div>
            <h1 className={styles.heroTitle}>{ui.lookupTitle}</h1>
            <p className={styles.heroLead}>{ui.lookupLead}</p>
            <form className={styles.lookup} style={{ maxWidth: "42rem" }} onSubmit={handleLookupSubmit}>
              <input
                aria-label={ui.lookupPlaceholder}
                className={styles.heroLookupInput}
                placeholder={ui.lookupPlaceholder}
                value={lookupInput}
                onChange={(event) => setLookupInput(event.target.value)}
                required
              />
              <button className={styles.goldAction} type="submit">
                <Search size={15} aria-hidden="true" /> {ui.lookupAction}
              </button>
            </form>
          </div>
        </section>

        {isTraceSimulationEnabled() ? (
          <section className={styles.simulationLabSection} aria-labelledby="simulation-lab-heading">
            <header className={styles.simulationHeader}>
              <div>
                <p className={styles.darkEyebrow}>
                  {language === "vi"
                    ? "Ánh xạ Production · Sen An Giang · Trà Lâm Đồng · Mở bán TP.HCM"
                    : "Production Simulation · An Giang Lotus · Lam Dong Tea · HCMC Retail"}
                </p>
                <h2 id="simulation-lab-heading" className={styles.simulationTitle}>
                  {language === "vi"
                    ? "Bộ kịch bản giả lập thực tế chuỗi cung ứng Senova Petal Pack"
                    : "Interactive provenance scenarios for Senova Petal Pack"}
                </h2>
                <p className={styles.simulationLead}>
                  {language === "vi"
                    ? "Chọn một mã hộp hoặc mã lô bên dưới để mô phỏng trực tiếp hành trình khách hàng tại TP. Hồ Chí Minh quét mã QR bao bì (/q/MÃ), kiểm tra bản đồ thổ nhưỡng, bóc tem xác thực một lần và mở nghi thức pha trà."
                    : "Select a live unit seal or batch code below to simulate the end-to-end Ho Chi Minh City customer journey from physical QR scan (/q/CODE) to terroir verification, seal activation, and brewing ritual."}
                </p>
              </div>
              <span className={styles.simulationFlowBadge}>
                <ShieldCheck size={14} aria-hidden="true" />
                <span>/q/&lt;CODE&gt; → /trace/&lt;CODE&gt; → /experience/petal-pack</span>
              </span>
            </header>

            <div className={styles.simulationGrid}>
              {simCards.map((card) => (
                <article className={styles.simulationCard} key={card.code}>
                  <div>
                    <div className={styles.simulationCardTop}>
                      <span className={styles.simulationCodePill}>{card.code}</span>
                      <span className={styles.simulationStatusTag}>{card.tag}</span>
                    </div>
                    <h3 className={styles.simulationCardTitle}>{card.title}</h3>
                    <p className={styles.simulationCardBody}>{card.body}</p>
                  </div>
                  {card.secret ? (
                    <p className={styles.simulationSecretHint}>
                      {language === "vi" ? "Mã bí mật dưới tem mẫu: " : "Demo under-seal secret: "}
                      <strong>{card.secret}</strong>
                    </p>
                  ) : null}
                  <div className={styles.simulationCardActions}>
                    <Link className={styles.simulationActionPrimary} href={`/trace/${encodeURIComponent(card.code)}`}>
                      <span>{language === "vi" ? "Mở hồ sơ truy xuất" : "Inspect dossier"}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </Link>
                    <Link className={styles.simulationActionSecondary} href={card.qrHref}>
                      <span>{language === "vi" ? "Giả lập quét QR (/q)" : "Simulate QR scan (/q)"}</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    );
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <section className={styles.heroSection}>
          <div className={styles.heroInner} role="status" aria-live="polite">
            <p className={styles.goldEyebrow}>{ui.dossierEyebrow}</p>
            <p className={styles.heroLead}>{ui.loading}</p>
            <div className={styles.skeletonGrid}>
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!record) {
    return (
      <main className={styles.page}>
        <section className={styles.heroSection}>
          <div className={styles.heroInner}>
            <p className={styles.goldEyebrow}>{ui.dossierEyebrow}</p>
            <h1 className={styles.heroTitle}>{normalizedCode}</h1>
            <p className={styles.error} style={{ marginTop: "1rem" }} role="alert">{error}</p>
            <div className={styles.heroActions}>
              {errorKind === "network" ? (
                <button type="button" className={styles.goldAction} onClick={() => setReloadNonce((n) => n + 1)}>
                  <RefreshCw size={15} aria-hidden="true" /> {ui.retry}
                </button>
              ) : null}
              <Link className={styles.outlineGoldAction} href={`/trace/${encodeURIComponent(normalizedCode)}/support`}>
                <HelpCircle size={15} aria-hidden="true" /> {ui.contactSupport}
              </Link>
              <Link className={styles.outlineGoldAction} href="/products">{ui.viewProducts}</Link>
            </div>
            <form className={styles.lookup} style={{ maxWidth: "40rem" }} onSubmit={handleLookupSubmit}>
              <input
                aria-label={ui.lookupPlaceholder}
                className={styles.heroLookupInput}
                placeholder={ui.lookupPlaceholder}
                value={lookupInput}
                onChange={(event) => setLookupInput(event.target.value)}
                required
              />
              <button className={styles.goldAction} type="submit">{ui.lookupOther}</button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  // Normalize view model across UnitTrace, BatchTrace, and Pilot QR
  const productSlug =
    record.kind === "unit"
      ? record.data.product.slug
      : record.kind === "batch"
        ? record.data.productSlug
        : record.productSlug;
  const seedProduct = getSeedProductBySlug(productSlug);
  const localizedSeed = seedProduct ? getLocalizedProduct(seedProduct, language) : undefined;
  const productName =
    record.kind === "unit"
      ? record.data.product.name
      : record.kind === "batch"
        ? record.data.product?.name ?? localizedSeed?.name ?? productSlug
        : localizedSeed?.name ?? record.productName;
  const productRole =
    record.kind === "unit"
      ? record.data.product.role
      : record.kind === "batch"
        ? record.data.product?.role ?? localizedSeed?.role ?? "Mở"
        : localizedSeed?.role ?? "Mở";
  const productImage = publicImageUrl(seedProduct?.image ?? "/assets/products/petal-pack-optimized.jpg");
  const batchCode =
    record.kind === "unit"
      ? record.data.batch.batchCode
      : record.kind === "batch"
        ? record.data.batchCode
        : record.batchCode;
  const productionDate =
    record.kind === "unit"
      ? record.data.batch.productionDate
      : record.kind === "batch"
        ? record.data.productionDate
        : null;
  const packagedAt =
    record.kind === "unit"
      ? record.data.batch.packagedAt
      : record.kind === "batch"
        ? record.data.packagedAt
        : null;
  const bestBeforeRaw =
    record.kind === "unit"
      ? record.data.batch.bestBefore
      : record.kind === "batch"
        ? record.data.bestBefore
        : null;
  const bestBeforeInfo = computeRecommendedBestBefore(bestBeforeRaw, packagedAt, productionDate, localeTag, language);

  const sourceSummary: Record<string, unknown> =
    record.kind === "unit"
      ? record.data.trace.sourceSummary
      : record.kind === "batch"
        ? record.data.sourceSummary
        : {
            teaType: language === "vi" ? "Trà xanh Lâm Đồng trong búp sen sấy khô An Giang" : "Lam Dong green tea in whole dried An Giang lotus bud",
            teaRegion: language === "vi" ? "Lâm Đồng" : "Lam Dong Highlands",
            lotusRegion: "An Giang",
          };
  const timeline: TraceTimelineItem[] =
    record.kind === "unit"
      ? record.data.trace.timeline
      : record.kind === "batch"
        ? record.data.timeline
        : [];
  const documents: TraceDocumentItem[] =
    record.kind === "unit"
      ? record.data.trace.documents ?? []
      : record.kind === "batch"
        ? record.data.documents ?? []
        : [];
  const proof: TraceProof | undefined =
    record.kind === "unit"
      ? record.data.proof
      : record.kind === "batch"
        ? record.data.proof
        : undefined;
  const experiencePath =
    record.kind === "unit"
      ? record.data.content.experiencePath
      : record.kind === "batch"
        ? record.data.content?.experiencePath ?? `/experience/${productSlug}`
        : `/experience/${productSlug}`;

  const unitStatus = record.kind === "unit" ? record.data.verification.status : undefined;
  const unitCopy = unitStatus ? STATUS_COPY[language][unitStatus] : undefined;
  const isRecalled =
    (record.kind === "unit" && record.data.verification.status === "recalled") ||
    (record.kind === "batch" && record.data.status === "recalled");
  const recallMessage =
    record.kind === "unit"
      ? record.data.verification.publicMessage
      : record.kind === "batch"
        ? record.data.publicMessage
        : null;
  const isFlagged = Boolean(unitStatus && ["compromised", "suspicious", "recheck"].includes(unitStatus));

  const crestLabel = isRecalled
    ? STATUS_COPY[language].recalled.label
    : unitCopy
      ? unitCopy.label
      : record.kind === "batch"
        ? ui.batchCrest
        : ui.pilotCrest;
  const crestToneClass = isRecalled
    ? styles.crestDanger
    : unitCopy
      ? unitCopy.crest === "danger"
        ? styles.crestDanger
        : unitCopy.crest === "warning"
          ? styles.crestWarning
          : styles.crestSuccess
      : styles.crestSuccess;

  const packSpec = PRODUCT_PACK_SPECS[language][productSlug] ?? PRODUCT_PACK_SPECS[language]["petal-pack"];
  const extraSourceEntries = Object.entries(sourceSummary).filter(
    ([key, val]) =>
      val !== null &&
      val !== undefined &&
      val !== "" &&
      !["teaCoords", "lotusCoords", "facilityCoords"].includes(key),
  );
  const effectiveHash = proof?.rootHash || proof?.localRootHash;
  const isProofVerified = Boolean(proof && proof.status === "confirmed" && proof.match);

  return (
    <main className={styles.page}>
      {/* SECTION 01: FULL-BLEED DARK FOREST & GOLD PROVENANCE HERO */}
      <section className={styles.heroSection}>
        <div className={styles.heroInner}>
          {isRecalled ? (
            <div className={`${styles.noticeBanner} ${styles.noticeDanger}`} role="alert">
              <p className={styles.noticeTitle}><ShieldAlert size={18} aria-hidden="true" /> {ui.recallHeading}</p>
              <p className={styles.noticeBody}>{recallMessage || STATUS_COPY[language].recalled.body}</p>
            </div>
          ) : isFlagged && unitCopy ? (
            <div className={`${styles.noticeBanner} ${unitStatus === "compromised" ? styles.noticeDanger : ""}`} role="status">
              <p className={styles.noticeTitle}><AlertTriangle size={18} aria-hidden="true" /> {ui.riskHeading}</p>
              <p className={styles.noticeBody}>{unitCopy.body}</p>
            </div>
          ) : null}

          <div className={styles.heroGrid}>
            <div>
              <p className={styles.goldEyebrow}>{ui.dossierEyebrow}</p>
              <div className={styles.badgeRow} aria-live="polite">
                <span className={`${styles.statusCrest} ${crestToneClass}`}>
                  {crestToneClass === styles.crestDanger ? (
                    <ShieldAlert size={14} aria-hidden="true" />
                  ) : crestToneClass === styles.crestWarning ? (
                    <AlertTriangle size={14} aria-hidden="true" />
                  ) : (
                    <ShieldCheck size={14} aria-hidden="true" />
                  )}
                  {crestLabel}
                </span>
                <span className={styles.domainSeal}>
                  <Lock size={12} aria-hidden="true" /> {ui.domainSeal}
                </span>
              </div>

              <h1 className={styles.heroTitle} ref={statusHeadingRef} tabIndex={-1}>{productName}</h1>
              <p className={styles.heroRoleLine}>
                {localizedSeed?.tagline ?? (language === "vi" ? `Vai trò nghi thức: ${productRole}` : `Ritual role: ${productRole}`)}
              </p>
              <p className={styles.heroLead}>
                {unitCopy ? unitCopy.body : ui.tierBody}
              </p>

              {activationNotice ? (
                <p className={`${styles.statusCrest} ${styles.crestSuccess}`} style={{ marginTop: "1rem" }} role="status">
                  <CheckCircle2 size={15} aria-hidden="true" /> {activationNotice}
                </p>
              ) : null}

              <dl className={styles.heroMetrics}>
                <div className={styles.heroMetric}>
                  <dt>{record.kind === "unit" ? ui.metricCode : ui.metricBatch}</dt>
                  <dd>{record.kind === "unit" ? record.data.publicCode : batchCode}</dd>
                  {record.kind === "unit" ? <small>{ui.metricBatch}: {batchCode}</small> : <small>Batch QR</small>}
                </div>
                <div className={styles.heroMetric}>
                  <dt>{ui.metricCrafted}</dt>
                  <dd>{productionDate ? new Date(productionDate).toLocaleDateString(localeTag) : (packagedAt ? new Date(packagedAt).toLocaleDateString(localeTag) : ui.updating)}</dd>
                  <small>{language === "vi" ? "Mẻ ướp kiểm soát" : "Small-batch craft"}</small>
                </div>
                <div className={styles.heroMetric}>
                  <dt>{ui.metricPacked}</dt>
                  <dd>{packagedAt ? new Date(packagedAt).toLocaleDateString(localeTag) : ui.updating}</dd>
                  <small>{language === "vi" ? "Niêm phong kín khí" : "Aroma-sealed"}</small>
                </div>
                <div className={styles.heroMetric}>
                  <dt>{ui.metricBestBefore}</dt>
                  <dd>{bestBeforeInfo.primary}</dd>
                  <small>{bestBeforeInfo.sub}</small>
                </div>
              </dl>

              <div className={styles.heroActions}>
                <Link
                  className={styles.goldAction}
                  href={experiencePath}
                  onClick={() => {
                    const grantedProductSlug = productSlug as ProductId;
                    const ticket = createQrAccessTicket(normalizedCode, grantedProductSlug, batchCode);
                    saveQrAccessGrant({
                      code: normalizedCode,
                      productSlug: grantedProductSlug,
                      batchCode,
                      grantedAt: Date.now(),
                      expiresAt: Date.now() + 4 * 60 * 60 * 1000,
                      ticket,
                    });
                    trackEvent({ eventName: "trace_experience_continue", productSlug: grantedProductSlug, batchCode });
                  }}
                >
                  <span>{ui.openExperience}</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </Link>
                <a className={styles.outlineGoldAction} href="#ledger-certificate">
                  <Award size={14} aria-hidden="true" />
                  <span>{ui.jumpCertificate}</span>
                </a>
                <Link className={styles.outlineGoldAction} href={`/trace/${encodeURIComponent(normalizedCode)}/support`}>
                  <HelpCircle size={14} aria-hidden="true" />
                  <span>{ui.contactSupport}</span>
                </Link>
              </div>
            </div>

            <aside className={styles.heroPortraitCard}>
              <div className={styles.heroPortraitMedia}>
                <img src={productImage} alt={productName} fetchPriority="high" />
              </div>
              <div className={styles.heroPlaque}>
                <div className={styles.heroPlaqueRow}>
                  <span>{ui.plaqueProducer}</span>
                  <strong>{ui.plaqueProducerVal}</strong>
                </div>
                <div className={styles.heroPlaqueRow}>
                  <span>{ui.plaquePurity}</span>
                  <strong>{ui.plaquePurityVal}</strong>
                </div>
                <div className={styles.heroPlaqueRow}>
                  <span>{ui.plaqueLedger}</span>
                  <strong>
                    {isProofVerified
                      ? `SHA-256 Verified · Rev #${proof?.revision ?? 1}`
                      : proof
                        ? `${proof.network} · ${proof.status}`
                        : "Senova Pilot Registry"}
                  </strong>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION 02: INTERACTIVE TERROIR & SUPPLY-CHAIN CARTOGRAPHY */}
      <ProvenanceMap sourceSummary={sourceSummary} timeline={timeline} />

      {/* SECTION 03 – 05: CONCRETE SPECIFICATIONS, CRAFT LEDGER & CRYPTOGRAPHIC CERTIFICATE */}
      <div className={styles.dossierBody}>
        <div className={styles.mobileSegmentBar} role="tablist" aria-label={ui.sec1Title}>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === "ingredients"}
            className={`${styles.mobileSegmentBtn} ${mobileSection === "ingredients" ? styles.mobileSegmentBtnActive : ""}`}
            onClick={() => setMobileSection("ingredients")}
          >
            {ui.mobTabIngredients}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === "quality"}
            className={`${styles.mobileSegmentBtn} ${mobileSection === "quality" ? styles.mobileSegmentBtnActive : ""}`}
            onClick={() => setMobileSection("quality")}
          >
            {ui.mobTabQuality}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === "timeline"}
            className={`${styles.mobileSegmentBtn} ${mobileSection === "timeline" ? styles.mobileSegmentBtnActive : ""}`}
            onClick={() => setMobileSection("timeline")}
          >
            {ui.mobTabTimeline} ({timeline.length})
          </button>
        </div>

        {/* 01 & 02: BOTANICAL PROVENANCE + QUALITY / STORAGE / BREWING */}
        <section
          className={`${styles.editorialSplit} ${mobileSection === "timeline" ? styles.mobileTabHidden : ""}`}
          aria-label={ui.sec1Title}
        >
          <article className={`${styles.dossierCard} ${mobileSection !== "ingredients" ? styles.mobileTabHidden : ""}`}>
            <p className={styles.darkEyebrow}>{ui.sec1Eyebrow}</p>
            <h2 className={styles.dossierCardTitle}>{ui.sec1Title}</h2>
            <dl className={styles.specTable}>
              <div className={styles.specRow}>
                <dt>{ui.specLine}</dt>
                <dd>{productName} · {productRole}</dd>
              </div>
              {extraSourceEntries.map(([key, value]) => (
                <div className={styles.specRow} key={key}>
                  <dt>{formatKeyLabel(key, language)}</dt>
                  <dd>{typeof value === "object" ? JSON.stringify(value) : String(value)}</dd>
                </div>
              ))}
              {!sourceSummary.netWeight ? (
                <div className={styles.specRow}>
                  <dt>{ui.specPack}</dt>
                  <dd>{packSpec.spec}</dd>
                </div>
              ) : null}
              {!sourceSummary.processingMethod ? (
                <div className={styles.specRow}>
                  <dt>{ui.specCraft}</dt>
                  <dd>{packSpec.craftMethod}</dd>
                </div>
              ) : null}
              <div className={styles.specRow}>
                <dt>{ui.specPackaging}</dt>
                <dd>{packSpec.packaging}</dd>
              </div>
              <div className={styles.specRow}>
                <dt>{ui.specOriginCountry}</dt>
                <dd>{ui.specOriginCountryVal}</dd>
              </div>
            </dl>
          </article>

          <article className={`${styles.dossierCard} ${mobileSection !== "quality" ? styles.mobileTabHidden : ""}`}>
            <p className={styles.darkEyebrow}>{ui.sec2Eyebrow}</p>
            <h2 className={styles.dossierCardTitle}>{ui.sec2Title}</h2>
            <dl className={styles.specTable}>
              <div className={styles.specRow}>
                <dt>{ui.qaMoisture}</dt>
                <dd>{ui.qaMoistureVal}</dd>
              </div>
              <div className={styles.specRow}>
                <dt>{ui.qaSensory}</dt>
                <dd>{ui.qaSensoryVal}</dd>
              </div>
              <div className={styles.specRow}>
                <dt>{ui.qaSafety}</dt>
                <dd>{ui.qaSafetyVal}</dd>
              </div>
              <div className={styles.specRow}>
                <dt>{ui.qaBrewing}</dt>
                <dd>{formatBrewingSummary(seedProduct, language)}</dd>
              </div>
              <div className={styles.specRow}>
                <dt>{ui.qaStorage}</dt>
                <dd>{ui.qaStorageVal}</dd>
              </div>
            </dl>
            <div className={styles.pillarBadges}>
              <span className={styles.pillarBadge}><Leaf size={13} aria-hidden="true" /> 100% Natural Botanical</span>
              <span className={styles.pillarBadge}><FileCheck2 size={13} aria-hidden="true" /> Batch QA Controlled</span>
              <span className={styles.pillarBadge}><ShieldCheck size={13} aria-hidden="true" /> Tamper-Evident Hash</span>
            </div>
          </article>
        </section>

        {/* 03: CHRONOLOGICAL CRAFT & AUDIT TIMELINE */}
        <section
          className={`${styles.dossierCard} ${mobileSection !== "timeline" ? styles.mobileTabHidden : ""}`}
          aria-labelledby="craft-timeline-heading"
        >
          <header className={styles.timelineSectionHeader}>
            <div>
              <p className={styles.darkEyebrow}>{ui.timelineEyebrow}</p>
              <h2 id="craft-timeline-heading" className={styles.dossierCardTitle}>{ui.timelineTitle}</h2>
            </div>
            <span className={styles.pillarBadge}>
              {timeline.length} {ui.timelineCountUnit}
            </span>
          </header>

          {timeline.length ? (
            <ol className={styles.sequenceLedger}>
              {timeline.map((item, idx) => {
                const detailEntries = Object.entries(item.details ?? {});
                return (
                  <li className={styles.sequenceRow} key={`${item.type}-${item.occurredAt}-${idx}`}>
                    <span className={styles.sequenceIndex}>{String(idx + 1).padStart(2, "0")}</span>
                    <div className={styles.sequenceMeta}>
                      <time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString(localeTag)}</time>
                      <span>{item.locationLabel || "Vietnam"}</span>
                      <span>{item.actorOrg || ui.actorDefault}</span>
                    </div>
                    <div className={styles.sequenceContent}>
                      <h3>{item.title || item.type.replace(/_/g, " ")}</h3>
                      <span className={styles.eventTag}>{item.type}</span>
                      {detailEntries.length > 0 ? (
                        <div className={styles.eventDetailsGrid}>
                          {detailEntries.map(([dKey, dVal]) => (
                            <span className={styles.eventDetailChip} key={dKey}>
                              <strong>{formatKeyLabel(dKey, language)}:</strong> {String(dVal)}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {item.payloadHash ? (
                        <p className={styles.eventHashLine}>Event Integrity Hash: {item.payloadHash}</p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className={styles.noticeBody} style={{ marginTop: "1.25rem" }}>{ui.emptyTimeline}</p>
          )}
        </section>

        {/* 04 & 05: PHYSICAL SEAL ACTIVATION / TIER LOOKUP + CRYPTOGRAPHIC LEDGER CERTIFICATE */}
        <section id="ledger-certificate" className={styles.editorialSplit}>
          {record.kind === "unit" && record.data.verification.status === "valid-unactivated" ? (
            <article className={styles.dossierCard}>
              <p className={styles.darkEyebrow}>{ui.activationEyebrow}</p>
              <h2 className={styles.dossierCardTitle}>{ui.activationTitle}</h2>
              <p className={styles.noticeBody}>{ui.activationText}</p>
              {isTraceSimulationEnabled() && findMockUnitRecord(normalizedCode)?.demoSecretCode ? (
                <div className={styles.demoSealBox}>
                  <p className={styles.demoSealText}>
                    {language === "vi"
                      ? `Giả lập tem vật lý trên hộp mẫu (${normalizedCode}): mã ẩn dưới lớp phủ là `
                      : `Physical seal simulation (${normalizedCode}): under-seal code is `}
                    <strong>{findMockUnitRecord(normalizedCode)?.demoSecretCode}</strong>
                  </p>
                  <button
                    type="button"
                    className={styles.demoSealAutofillBtn}
                    onClick={() => {
                      const demoCode = findMockUnitRecord(normalizedCode)?.demoSecretCode ?? "";
                      setSecret(demoCode);
                      setSealOpened(true);
                      setActivationError("");
                    }}
                  >
                    {language === "vi" ? "Điền nhanh mã tem mẫu" : "Autofill demo seal code"}
                  </button>
                </div>
              ) : null}
              <form className={styles.form} onSubmit={(event) => { void handleActivate(event); }} noValidate>
                <div>
                  <label htmlFor="secret-code" style={{ display: "block", fontWeight: 700, fontSize: "0.8rem", marginBottom: "0.35rem" }}>
                    {ui.secretLabel}
                  </label>
                  <input
                    id="secret-code"
                    className={`${styles.input} ${styles.codeInput}`}
                    value={secret}
                    onChange={(event) => setSecret(event.target.value)}
                    minLength={8}
                    autoComplete="off"
                    placeholder="XXXX-XXXX-XXXX"
                    aria-describedby={activationError ? "secret-code-error" : "secret-code-privacy"}
                    required
                  />
                </div>
                <label className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={sealOpened}
                    onChange={(event) => setSealOpened(event.target.checked)}
                  />
                  <span>{ui.sealConfirm}</span>
                </label>
                <p id="secret-code-privacy" className={styles.privacyNote}>{ui.privacyNote}</p>
                <button className={styles.button} disabled={activating || secret.trim().length < 8} type="submit">
                  <ShieldCheck size={15} aria-hidden="true" />
                  {activating ? ui.verifying : ui.verifyBtn}
                </button>
                {activationError ? <p id="secret-code-error" className={styles.error} role="alert">{activationError}</p> : null}
              </form>
            </article>
          ) : record.kind === "unit" && record.data.verification.activatedAt ? (
            <article className={styles.dossierCard}>
              <p className={styles.darkEyebrow}>{ui.activationEyebrow}</p>
              <h2 className={styles.dossierCardTitle}>{ui.activatedCardTitle}</h2>
              <p className={styles.noticeBody}>{unitCopy?.body}</p>
              <dl className={styles.specTable}>
                <div className={styles.specRow}>
                  <dt>{ui.metricCode}</dt>
                  <dd>{record.data.publicCode}</dd>
                </div>
                <div className={styles.specRow}>
                  <dt>{ui.activatedAtLabel}</dt>
                  <dd>{new Date(record.data.verification.activatedAt).toLocaleString(localeTag)}</dd>
                </div>
              </dl>
              <form className={styles.lookup} onSubmit={handleLookupSubmit}>
                <input
                  aria-label={ui.lookupPlaceholder}
                  className={`${styles.input} ${styles.codeInput}`}
                  placeholder={ui.lookupPlaceholder}
                  value={lookupInput}
                  onChange={(event) => setLookupInput(event.target.value)}
                  required
                />
                <button className={styles.buttonSecondary} type="submit">{ui.lookupOther}</button>
              </form>
            </article>
          ) : (
            <article className={styles.dossierCard}>
              <p className={styles.darkEyebrow}>{ui.tierEyebrow}</p>
              <h2 className={styles.dossierCardTitle}>{ui.tierTitle}</h2>
              <p className={styles.noticeBody}>{ui.tierBody}</p>
              <form className={styles.lookup} onSubmit={handleLookupSubmit}>
                <input
                  aria-label={ui.lookupPlaceholder}
                  className={`${styles.input} ${styles.codeInput}`}
                  placeholder={ui.lookupPlaceholder}
                  value={lookupInput}
                  onChange={(event) => setLookupInput(event.target.value)}
                  required
                />
                <button className={styles.button} type="submit">
                  <Search size={14} aria-hidden="true" /> {ui.lookupAction}
                </button>
              </form>
            </article>
          )}

          <article className={styles.certificateCard}>
            <div className={styles.certificateSealRow}>
              <p className={styles.goldEyebrow}>{ui.certEyebrow}</p>
              <span className={`${styles.statusCrest} ${isProofVerified ? styles.crestSuccess : styles.crestWarning}`}>
                <ShieldCheck size={13} aria-hidden="true" />
                {isProofVerified ? ui.certVerified : ui.certPending}
              </span>
            </div>

            <h2 className={styles.dossierCardTitle}>{ui.certTitle}</h2>
            <p className={styles.privacyNote}>{ui.certExplain}</p>

            <dl className={styles.proofMetaGrid}>
              <div className={styles.proofMetaCell}>
                <dt>{ui.networkLabel}</dt>
                <dd>{proof?.network ?? "senova-ledger"}</dd>
              </div>
              <div className={styles.proofMetaCell}>
                <dt>{ui.schemaLabel}</dt>
                <dd>trace-bundle-v1</dd>
              </div>
              <div className={styles.proofMetaCell}>
                <dt>{ui.revisionLabel}</dt>
                <dd>Revision #{proof?.revision ?? 1}</dd>
              </div>
            </dl>

            {effectiveHash ? (
              <div className={styles.hashBox}>
                <div className={styles.hashLabel}>
                  <span>{ui.rootHashLabel}</span>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() => {
                      trackEvent({ eventName: "trace_proof_view", productSlug: productSlug as ProductId, batchCode, status: proof?.status });
                      void copyValue("root", effectiveHash);
                    }}
                  >
                    <Copy size={12} aria-hidden="true" /> {copiedKey === "root" ? ui.copied : ui.copy}
                  </button>
                </div>
                <p className={styles.hash}>{effectiveHash}</p>
              </div>
            ) : null}

            {proof?.transactionId ? (
              <div className={styles.hashBox}>
                <div className={styles.hashLabel}>
                  <span>{ui.txIdLabel}</span>
                  <button type="button" className={styles.copyBtn} onClick={() => { void copyValue("tx", proof.transactionId ?? ""); }}>
                    <Copy size={12} aria-hidden="true" /> {copiedKey === "tx" ? ui.copied : ui.copy}
                  </button>
                </div>
                <p className={styles.hash}>{proof.transactionId}</p>
              </div>
            ) : null}

            <div style={{ marginTop: "1.15rem" }}>
              <p className={styles.goldEyebrow} style={{ fontSize: "0.65rem" }}>{ui.docsHeading}</p>
              {documents.length > 0 ? (
                <ul className={styles.docList}>
                  {documents.map((doc) => (
                    <li className={styles.docItem} key={`${doc.documentType}-${doc.sha256}`}>
                      <strong>{doc.documentType}</strong>
                      {doc.issuedBy ? ` · ${doc.issuedBy}` : ""}
                      {doc.issuedAt ? ` (${new Date(doc.issuedAt).toLocaleDateString(localeTag)})` : ""}
                      <code>{doc.sha256}</code>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.privacyNote} style={{ marginTop: "0.4rem" }}>{ui.defaultDocNote}</p>
              )}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
