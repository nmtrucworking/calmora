import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  Anchor,
  Boxes,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { getAdminTraceSsotPresets } from "@features/content/ssot/senovaProvenanceSsot";
import { useAdminStore } from "./AdminStore";
import { ConfirmDialog, EmptyState, KpiCard, PageHeader, formatDate } from "./AdminUI";
import {
  addAdminTraceBatchDocument,
  addAdminTraceBatchEvent,
  anchorAdminTraceBatch,
  approveAdminTraceBatch,
  bulkTransitionAdminTraceUnits,
  createAdminTraceBatch,
  getAdminTraceBatch,
  issueAdminTraceUnits,
  listAdminProducts,
  listAdminTraceAnchors,
  listAdminTraceBatches,
  listAdminTraceOutbox,
  listAdminTraceUnits,
  processAdminTraceAnchors,
  recallAdminTraceBatch,
  retryAdminTraceOutbox,
  reviewAdminTraceUnitRisk,
  transitionAdminTraceUnit,
  voidAdminTraceUnit,
} from "./adminApi";
import type {
  AdminProduct,
  AdminTraceAnchor,
  AdminTraceBatchDetail,
  AdminTraceBatchSummary,
  AdminTraceBulkTransitionResult,
  AdminTraceIssueResult,
  AdminTraceOutboxJob,
  AdminTraceUnit,
  TraceRiskDecision,
  TraceTransitionAction,
} from "./types";

type TabId = "batches" | "units" | "risk" | "ledger";

const EVENT_PRESETS: { value: string; label: string; defaultTitle: string }[] = [
  { value: "lotus_received", label: "lotus_received · Tiếp nhận hoa sen", defaultTitle: "Tiếp nhận nguyên liệu sen tươi" },
  { value: "tea_base_checked", label: "tea_base_checked · Kiểm định trà nền", defaultTitle: "Kiểm định lô trà xanh nền" },
  { value: "scenting_completed", label: "scenting_completed · Ủ hương sen", defaultTitle: "Hoàn tất chu kỳ ướp hương sen" },
  { value: "drying_completed", label: "drying_completed · Sấy định hương", defaultTitle: "Hoàn tất sấy giữ hương nhiệt độ thấp" },
  { value: "qa_verified", label: "qa_verified · Kiểm soát chất lượng", defaultTitle: "Đạt kiểm định chất lượng cảm quan & độ ẩm" },
  { value: "packaging_completed", label: "packaging_completed · Đóng gói & niêm phong", defaultTitle: "Đóng gói và dán tem định danh" },
];

const NEXT_TRANSITION: Partial<Record<AdminTraceUnit["status"], { action: TraceTransitionAction; label: string }>> = {
  generated: { action: "mark-printed", label: "Đánh dấu Đã in" },
  printed: { action: "mark-packed", label: "Đánh dấu Đóng gói" },
  packed: { action: "mark-distributed", label: "Đánh dấu Phân phối" },
};

function hasPerm(permissions: string[] | undefined, code: string) {
  return !permissions || permissions.includes(code);
}

function badgeClass(status: string) {
  if (["approved", "distributed", "activated", "confirmed", "normal"].includes(status)) return "adminBadge adminBadge--active";
  if (["draft", "generated", "printed", "packed", "pending", "watch", "recheck"].includes(status)) return "adminBadge adminBadge--draft";
  if (["recalled", "compromised", "suspicious", "high", "failed"].includes(status)) return "adminBadge adminBadge--expired";
  return "adminBadge adminBadge--archived";
}

function downloadCsvOnce(batchCode: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `senova-trace-secrets-${batchCode.toLowerCase()}-${Date.now()}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const SSOT_TRACE_PRESETS = getAdminTraceSsotPresets();

export default function TraceAdminPage({ permissions }: { permissions?: string[] }) {
  const { notify } = useAdminStore();
  const [catalogProducts, setCatalogProducts] = useState<AdminProduct[]>([]);
  const [tab, setTab] = useState<TabId>("batches");
  const [batches, setBatches] = useState<AdminTraceBatchSummary[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const selectedBatchIdRef = useRef("");
  const [batchDetail, setBatchDetail] = useState<AdminTraceBatchDetail | null>(null);
  const [units, setUnits] = useState<AdminTraceUnit[]>([]);
  const [riskUnits, setRiskUnits] = useState<AdminTraceUnit[]>([]);
  const [anchors, setAnchors] = useState<AdminTraceAnchor[]>([]);
  const [outbox, setOutbox] = useState<AdminTraceOutboxJob[]>([]);
  const [busy, setBusy] = useState(false);

  // Filters
  const [batchQuery, setBatchQuery] = useState("");
  const [batchStatusFilter, setBatchStatusFilter] = useState("");
  const [unitBatchFilter, setUnitBatchFilter] = useState("");
  const [unitStatusFilter, setUnitStatusFilter] = useState("");
  const [unitQuery, setUnitQuery] = useState("");

  // Create batch form
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [newBatchCode, setNewBatchCode] = useState("");
  const [newProductSlug, setNewProductSlug] = useState("petal-pack");
  const [newContentVersion, setNewContentVersion] = useState("v2");
  const [newProductionDate, setNewProductionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPackagedAt, setNewPackagedAt] = useState("");
  const [newBestBefore, setNewBestBefore] = useState("");
  const [newLotusRegion, setNewLotusRegion] = useState("An Giang");
  const [newTeaRegion, setNewTeaRegion] = useState("Lâm Đồng");
  const [newTeaType, setNewTeaType] = useState("Trà xanh Lâm Đồng trong búp sen sấy khô An Giang");
  const [newHarvestSeason, setNewHarvestSeason] = useState("Vụ Sen Chính Vụ 2026");
  const [newProcessingMethod, setNewProcessingMethod] = useState("Ủ trà xanh Lâm Đồng trong búp sen An Giang & sấy khô nguyên búp giữ hương nhiệt độ thấp (42–45°C)");
  const [newFacility, setNewFacility] = useState("Senova Craft & QA Atelier · TP. Hồ Chí Minh");
  const [newNetWeight, setNewNetWeight] = useState("01 búp sen sấy khô nguyên bông (An Giang) + 2g trà xanh Lâm Đồng / gói niêm phong");

  // Add event form
  const [eventType, setEventType] = useState(EVENT_PRESETS[0].value);
  const [eventTitle, setEventTitle] = useState(EVENT_PRESETS[0].defaultTitle);
  const [eventOccurredAt, setEventOccurredAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [eventLocation, setEventLocation] = useState("An Giang");
  const [eventActor, setEventActor] = useState("Senova Craft & QA Atelier");
  const [eventTempC, setEventTempC] = useState("");
  const [eventMoisture, setEventMoisture] = useState("");
  const [eventNote, setEventNote] = useState("");

  // Add QA document form
  const [docType, setDocType] = useState("SENSORY_AND_MOISTURE_QA");
  const [docIssuer, setDocIssuer] = useState("Senova Quality Control Lab");
  const [docRefCode, setDocRefCode] = useState("");
  const [docSha256, setDocSha256] = useState("");

  // Issue units & one-time export
  const [issueQuantity, setIssueQuantity] = useState(20);
  const [issueProfile, setIssueProfile] = useState("petal-pack-v1");
  const [issuedExport, setIssuedExport] = useState<{ batchCode: string; result: AdminTraceIssueResult } | null>(null);

  // Approve & Recall dialogs
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [confirmRecallOpen, setConfirmRecallOpen] = useState(false);
  const [recallReason, setRecallReason] = useState("QUALITY_REVIEW");
  const [recallMessage, setRecallMessage] = useState("Sản phẩm thuộc lô này đang được thu hồi để kiểm tra chất lượng. Vui lòng tạm ngưng sử dụng và liên hệ Senova.");
  const [recallNote, setRecallNote] = useState("");

  // Bulk transition
  const [bulkAction, setBulkAction] = useState<TraceTransitionAction>("mark-printed");
  const [bulkCodesText, setBulkCodesText] = useState("");
  const [bulkPreview, setBulkPreview] = useState<AdminTraceBulkTransitionResult | null>(null);

  // Void & Risk review forms
  const [voidTarget, setVoidTarget] = useState<AdminTraceUnit | null>(null);
  const [voidReason, setVoidReason] = useState("Tem lỗi trong quá trình in/dán trước khi xuất kho");
  const [riskTarget, setRiskTarget] = useState<AdminTraceUnit | null>(null);
  const [riskDecision, setRiskDecision] = useState<TraceRiskDecision>("clear-false-positive");
  const [riskReason, setRiskReason] = useState("");

  const canWriteBatch = hasPerm(permissions, "trace.batches.write");
  const canApproveBatch = hasPerm(permissions, "trace.batches.approve");
  const canIssueSecrets = hasPerm(permissions, "trace.units.export_secrets");
  const canWriteUnits = hasPerm(permissions, "trace.units.write");
  const canReviewRisk = hasPerm(permissions, "trace.risk.review");
  const canRecall = hasPerm(permissions, "trace.recall");
  const canWriteLedger = hasPerm(permissions, "trace.ledger.write");

  const refreshBatches = useCallback(async (preferredId?: string) => {
    const list = await listAdminTraceBatches({
      status: batchStatusFilter || undefined,
      q: batchQuery.trim() || undefined,
    });
    setBatches(list);
    const currentId = selectedBatchIdRef.current;
    const nextId = preferredId ?? (list.some((b) => b.id === currentId) ? currentId : list[0]?.id ?? "");
    selectedBatchIdRef.current = nextId;
    setSelectedBatchId(nextId);
    if (nextId) {
      const detail = await getAdminTraceBatch(nextId);
      setBatchDetail(detail);
    } else {
      setBatchDetail(null);
    }
  }, [batchQuery, batchStatusFilter]);

  const refreshUnits = useCallback(async () => {
    const list = await listAdminTraceUnits({
      batchId: unitBatchFilter || undefined,
      status: unitStatusFilter || undefined,
      q: unitQuery.trim() || undefined,
      limit: 150,
    });
    setUnits(list);
  }, [unitBatchFilter, unitQuery, unitStatusFilter]);

  const refreshRiskQueue = useCallback(async () => {
    const flagged = await listAdminTraceUnits({ riskLevel: "flagged", limit: 150 });
    setRiskUnits(flagged);
  }, []);

  const refreshLedger = useCallback(async () => {
    if (!canWriteLedger) return;
    const [anchorList, outboxList] = await Promise.all([listAdminTraceAnchors(), listAdminTraceOutbox()]);
    setAnchors(anchorList);
    setOutbox(outboxList);
  }, [canWriteLedger]);

  useEffect(() => {
    let active = true;
    void listAdminProducts()
      .then((items) => { if (active) setCatalogProducts(items); })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void listAdminTraceBatches({
      status: batchStatusFilter || undefined,
      q: batchQuery.trim() || undefined,
    })
      .then(async (list) => {
        if (!active) return;
        setBatches(list);
        const currentId = selectedBatchIdRef.current;
        const nextId = list.some((b) => b.id === currentId) ? currentId : list[0]?.id ?? "";
        selectedBatchIdRef.current = nextId;
        setSelectedBatchId(nextId);
        if (nextId) {
          const detail = await getAdminTraceBatch(nextId);
          if (active) setBatchDetail(detail);
        } else {
          setBatchDetail(null);
        }
      })
      .catch((reason: unknown) => {
        if (active) notify(reason instanceof Error ? reason.message : "Không thể tải danh sách lô truy xuất.", "error");
      });
    return () => {
      active = false;
    };
  }, [batchQuery, batchStatusFilter, notify]);

  useEffect(() => {
    let active = true;
    if (tab === "units") {
      void listAdminTraceUnits({
        batchId: unitBatchFilter || undefined,
        status: unitStatusFilter || undefined,
        q: unitQuery.trim() || undefined,
        limit: 150,
      })
        .then((list) => { if (active) setUnits(list); })
        .catch((reason: unknown) => { if (active) notify(reason instanceof Error ? reason.message : "Không thể tải danh sách đơn vị.", "error"); });
    } else if (tab === "risk") {
      void listAdminTraceUnits({ riskLevel: "flagged", limit: 150 })
        .then((flagged) => { if (active) setRiskUnits(flagged); })
        .catch((reason: unknown) => { if (active) notify(reason instanceof Error ? reason.message : "Không thể tải hàng đợi rủi ro.", "error"); });
    } else if (tab === "ledger" && canWriteLedger) {
      void Promise.all([listAdminTraceAnchors(), listAdminTraceOutbox()])
        .then(([anchorList, outboxList]) => {
          if (!active) return;
          setAnchors(anchorList);
          setOutbox(outboxList);
        })
        .catch((reason: unknown) => { if (active) notify(reason instanceof Error ? reason.message : "Không thể tải trạng thái Ledger.", "error"); });
    }
    return () => {
      active = false;
    };
  }, [canWriteLedger, notify, tab, unitBatchFilter, unitQuery, unitStatusFilter]);

  const kpis = useMemo(() => {
    return batches.reduce(
      (acc, item) => {
        acc.batches += 1;
        acc.totalUnits += item.unitCounts.total;
        acc.activatedUnits += item.unitCounts.activated;
        acc.distributedUnits += item.unitCounts.distributed + item.unitCounts.activated;
        acc.riskUnits += item.unitCounts.risk;
        return acc;
      },
      { batches: 0, totalUnits: 0, distributedUnits: 0, activatedUnits: 0, riskUnits: 0 },
    );
  }, [batches]);

  async function handleSelectBatch(batchId: string) {
    selectedBatchIdRef.current = batchId;
    setSelectedBatchId(batchId);
    setIssuedExport(null);
    try {
      setBatchDetail(await getAdminTraceBatch(batchId));
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể tải chi tiết lô.", "error");
    }
  }

  async function handleCreateBatch(event: FormEvent) {
    event.preventDefault();
    if (!newBatchCode.trim()) return;
    setBusy(true);
    try {
      const created = await createAdminTraceBatch({
        batchCode: newBatchCode.trim().toUpperCase(),
        productSlug: newProductSlug,
        contentVersion: newContentVersion.trim() || undefined,
        productionDate: newProductionDate || undefined,
        packagedAt: newPackagedAt ? new Date(newPackagedAt).toISOString() : undefined,
        bestBefore: newBestBefore || undefined,
        sourceSummary: {
          ...(newLotusRegion.trim() ? { lotusRegion: newLotusRegion.trim() } : {}),
          ...(newTeaRegion.trim() ? { teaRegion: newTeaRegion.trim() } : {}),
          ...(newTeaType.trim() ? { teaType: newTeaType.trim() } : {}),
          ...(newHarvestSeason.trim() ? { harvestSeason: newHarvestSeason.trim() } : {}),
          ...(newProcessingMethod.trim() ? { processingMethod: newProcessingMethod.trim() } : {}),
          ...(newFacility.trim() ? { facility: newFacility.trim() } : {}),
          ...(newNetWeight.trim() ? { netWeight: newNetWeight.trim() } : {}),
        },
      });
      setNewBatchCode("");
      setShowCreateBatch(false);
      await refreshBatches(created.id);
      notify(`Đã tạo lô ${created.batchCode} ở trạng thái bản nháp.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể tạo lô sản xuất.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddEvent(event: FormEvent) {
    event.preventDefault();
    if (!batchDetail) return;
    setBusy(true);
    try {
      await addAdminTraceBatchEvent(batchDetail.id, {
        eventType: eventType.trim(),
        occurredAt: new Date(eventOccurredAt).toISOString(),
        locationCode: eventLocation.trim() || undefined,
        actorOrg: eventActor.trim() || undefined,
        payload: {
          title: eventTitle.trim() || eventType,
          ...(eventTempC.trim() ? { targetTemperatureC: eventTempC.trim() } : {}),
          ...(eventMoisture.trim() ? { measuredMoisturePercent: eventMoisture.trim() } : {}),
          ...(eventNote.trim() ? { note: eventNote.trim() } : {}),
        },
      });
      setEventTempC("");
      setEventMoisture("");
      setEventNote("");
      await refreshBatches(batchDetail.id);
      notify("Đã ghi nhận mốc hành trình vào lô.");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể thêm sự kiện.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleHashLocalFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setDocSha256(`sha256:${hex}`);
      if (!docRefCode.trim()) setDocRefCode(file.name);
      notify(`Đã băm SHA-256 cục bộ cho tệp ${file.name}.`);
    } catch {
      notify("Không thể tính mã băm SHA-256 cho tệp này.", "error");
    }
  }

  async function handleAddDocument(event: FormEvent) {
    event.preventDefault();
    if (!batchDetail || docSha256.trim().length < 16) {
      notify("Vui lòng chọn tệp để băm tự động hoặc nhập mã SHA-256 hợp lệ.", "error");
      return;
    }
    setBusy(true);
    try {
      await addAdminTraceBatchDocument(batchDetail.id, {
        documentType: docType,
        sha256: docSha256.trim(),
        issuedBy: docIssuer.trim() || undefined,
        referenceCode: docRefCode.trim() || undefined,
      });
      setDocSha256("");
      setDocRefCode("");
      await refreshBatches(batchDetail.id);
      notify("Đã đính kèm chứng từ kiểm định vào hồ sơ lô.");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể đính kèm chứng từ.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveBatch() {
    if (!batchDetail) return;
    setConfirmApproveOpen(false);
    setBusy(true);
    try {
      await approveAdminTraceBatch(batchDetail.id);
      await refreshBatches(batchDetail.id);
      notify(`Đã phê duyệt công khai lô ${batchDetail.batchCode} và xếp hàng neo bằng chứng.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể phê duyệt lô.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleAnchorBatch() {
    if (!batchDetail) return;
    setBusy(true);
    try {
      await anchorAdminTraceBatch(batchDetail.id);
      await refreshBatches(batchDetail.id);
      notify(`Đã đồng bộ bằng chứng Ledger cho lô ${batchDetail.batchCode}.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể neo bằng chứng lô.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleRecallBatch() {
    if (!batchDetail || !recallReason.trim() || !recallMessage.trim()) return;
    setConfirmRecallOpen(false);
    setBusy(true);
    try {
      await recallAdminTraceBatch(batchDetail.id, {
        reasonCode: recallReason.trim(),
        publicMessage: recallMessage.trim(),
        internalNote: recallNote.trim() || undefined,
      });
      setRecallNote("");
      await refreshBatches(batchDetail.id);
      notify(`Đã kích hoạt thu hồi lô ${batchDetail.batchCode}.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể thu hồi lô.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleIssueUnits(event: FormEvent) {
    event.preventDefault();
    if (!batchDetail) return;
    setBusy(true);
    try {
      const result = await issueAdminTraceUnits(batchDetail.id, {
        quantity: issueQuantity,
        codeProfile: issueProfile.trim() || "unit-v1",
      });
      setIssuedExport({ batchCode: batchDetail.batchCode, result });
      await refreshBatches(batchDetail.id);
      notify(`Đã phát hành ${result.quantity} đơn vị định danh. Hãy tải ngay file CSV mã bí mật.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể phát hành mã đơn vị.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSingleTransition(unit: AdminTraceUnit, action: TraceTransitionAction) {
    setBusy(true);
    try {
      await transitionAdminTraceUnit(unit.id, { action, expectedVersion: unit.version });
      await Promise.all([refreshUnits(), refreshBatches()]);
      notify(`Đã cập nhật trạng thái cho mã ${unit.publicCode}.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể chuyển trạng thái đơn vị.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleBulkTransition(dryRun: boolean) {
    const publicCodes = bulkCodesText
      .split(/[\s,;]+/)
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);
    if (!publicCodes.length) {
      notify("Vui lòng nhập ít nhất một mã công khai.", "error");
      return;
    }
    setBusy(true);
    try {
      const result = await bulkTransitionAdminTraceUnits({ action: bulkAction, publicCodes, dryRun });
      setBulkPreview(result);
      if (!dryRun) {
        await Promise.all([refreshUnits(), refreshBatches()]);
        notify(`Đã chuyển trạng thái ${result.updatedCount}/${result.totalRequested} đơn vị.`);
      }
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể thực hiện chuyển trạng thái hàng loạt.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmVoid() {
    if (!voidTarget || voidReason.trim().length < 3) return;
    setBusy(true);
    try {
      await voidAdminTraceUnit(voidTarget.id, voidReason.trim());
      setVoidTarget(null);
      await Promise.all([refreshUnits(), refreshBatches()]);
      notify("Đã hủy mã đơn vị chưa phân phối.");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể hủy mã đơn vị.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitRiskReview(event: FormEvent) {
    event.preventDefault();
    if (!riskTarget || riskReason.trim().length < 3) {
      notify("Vui lòng nhập lý do rà soát tối thiểu 3 ký tự.", "error");
      return;
    }
    setBusy(true);
    try {
      await reviewAdminTraceUnitRisk(riskTarget.id, {
        decision: riskDecision,
        reason: riskReason.trim(),
      });
      setRiskTarget(null);
      setRiskReason("");
      await Promise.all([refreshRiskQueue(), refreshBatches()]);
      notify("Đã lưu quyết định rà soát rủi ro.");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể cập nhật rà soát rủi ro.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleProcessOutbox() {
    setBusy(true);
    try {
      const result = await processAdminTraceAnchors();
      await Promise.all([refreshLedger(), refreshBatches()]);
      notify(`Đã xử lý hàng đợi Ledger: ${result.processed} thành công, ${result.failed} lỗi.`);
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể đồng bộ hàng đợi Ledger.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleRetryJob(jobId: string) {
    setBusy(true);
    try {
      await retryAdminTraceOutbox(jobId);
      await refreshLedger();
      notify("Đã đưa job neo bằng chứng về trạng thái chờ xử lý lại.");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Không thể thử lại job outbox.", "error");
    } finally {
      setBusy(false);
    }
  }

  const productOptions = catalogProducts.length
    ? catalogProducts
    : [
        { id: "petal-pack", slug: "petal-pack", name: "Senova Petal Pack" },
        { id: "classic", slug: "classic", name: "Senova Classic Pack" },
        { id: "gift-set", slug: "gift-set", name: "Senova Gift Set" },
      ];

  return (
    <>
      <PageHeader
        eyebrow="Chuỗi cung ứng & xác thực"
        title="Truy xuất nguồn gốc"
        description="Quản lý lô sản xuất, phát hành tem định danh đơn vị, kiểm soát rủi ro quét mã và giám sát bằng chứng bất biến trên Ledger."
        action={
          canWriteBatch ? (
            <button
              type="button"
              className="adminButton adminButton--primary"
              onClick={() => {
                setTab("batches");
                setShowCreateBatch((v) => !v);
              }}
            >
              <Plus size={16} /> {showCreateBatch ? "Đóng form tạo lô" : "Tạo lô sản xuất"}
            </button>
          ) : undefined
        }
      />

      <section className="adminKpiGrid" aria-label="Chỉ số truy xuất">
        <KpiCard label="Tổng lô ghi nhận" value={String(kpis.batches)} delta="Hồ sơ lô sản xuất" icon={<Boxes size={20} />} />
        <KpiCard label="Đơn vị đã phát hành" value={kpis.totalUnits.toLocaleString("vi-VN")} delta={`${kpis.distributedUnits} đã xuất kho/phân phối`} icon={<ShieldCheck size={20} />} tone="blue" />
        <KpiCard label="Đã kích hoạt tem" value={kpis.activatedUnits.toLocaleString("vi-VN")} delta="Xác minh mã bí mật lần đầu" icon={<CheckCircle2 size={20} />} tone="gold" />
        <KpiCard label="Cần rà soát rủi ro" value={String(kpis.riskUnits)} delta="Quét sớm hoặc sai mã nhiều lần" icon={<AlertTriangle size={20} />} tone="pink" />
      </section>

      <div className="adminTraceTabs" role="tablist" aria-label="Phân hệ truy xuất">
        <button type="button" role="tab" aria-selected={tab === "batches"} className={`adminButton ${tab === "batches" ? "adminButton--primary" : "adminButton--ghost"}`} onClick={() => setTab("batches")}>
          1. Lô sản xuất & Hành trình
        </button>
        <button type="button" role="tab" aria-selected={tab === "units"} className={`adminButton ${tab === "units" ? "adminButton--primary" : "adminButton--ghost"}`} onClick={() => setTab("units")}>
          2. Đơn vị & Vận hành kho
        </button>
        <button type="button" role="tab" aria-selected={tab === "risk"} className={`adminButton ${tab === "risk" ? "adminButton--primary" : "adminButton--ghost"}`} onClick={() => setTab("risk")}>
          3. Rà soát rủi ro ({kpis.riskUnits})
        </button>
        {canWriteLedger ? (
          <button type="button" role="tab" aria-selected={tab === "ledger"} className={`adminButton ${tab === "ledger" ? "adminButton--primary" : "adminButton--ghost"}`} onClick={() => setTab("ledger")}>
            4. Bằng chứng Ledger & Outbox
          </button>
        ) : null}
      </div>

      {tab === "batches" ? (
        <>
          <datalist id="senova-regions-list">
            {SSOT_TRACE_PRESETS.allRegions.map((region) => (
              <option key={region} value={region} />
            ))}
          </datalist>
          <datalist id="senova-lotus-regions-list">
            {SSOT_TRACE_PRESETS.lotusRegions.map((region) => (
              <option key={region} value={region} />
            ))}
          </datalist>
          <datalist id="senova-tea-regions-list">
            {SSOT_TRACE_PRESETS.teaRegions.map((region) => (
              <option key={region} value={region} />
            ))}
          </datalist>
          <datalist id="senova-tea-types-list">
            {SSOT_TRACE_PRESETS.teaTypes.map((teaType) => (
              <option key={teaType} value={teaType} />
            ))}
          </datalist>
          <datalist id="senova-craft-methods-list">
            {SSOT_TRACE_PRESETS.processingMethods.map((method) => (
              <option key={method} value={method} />
            ))}
          </datalist>
          {showCreateBatch && canWriteBatch ? (
            <form className="adminCard" style={{ marginBottom: 20 }} onSubmit={(e) => { void handleCreateBatch(e); }}>
              <div className="adminCard__header">
                <div>
                  <h2>Khởi tạo lô sản xuất mới</h2>
                  <p>Lô khởi tạo ở trạng thái Bản nháp (chưa hiển thị công khai cho tới khi QA phê duyệt)</p>
                </div>
              </div>
              <div className="adminCard__body">
                <div className="adminFormGrid">
                  <div className="adminField">
                    <label htmlFor="new-batch-code">Mã lô (Batch code) <span>*</span></label>
                    <input id="new-batch-code" placeholder="PP-202612-B01" value={newBatchCode} onChange={(e) => setNewBatchCode(e.target.value)} required minLength={3} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-product">Dòng sản phẩm <span>*</span></label>
                    <select id="new-batch-product" value={newProductSlug} onChange={(e) => setNewProductSlug(e.target.value)}>
                      {productOptions.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
                    </select>
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-prod-date">Ngày sản xuất <span>*</span></label>
                    <input id="new-batch-prod-date" type="date" value={newProductionDate} onChange={(e) => setNewProductionDate(e.target.value)} required />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-version">Content version</label>
                    <input id="new-batch-version" value={newContentVersion} onChange={(e) => setNewContentVersion(e.target.value)} placeholder="v2" />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-packed">Thời điểm đóng gói</label>
                    <input id="new-batch-packed" type="datetime-local" value={newPackagedAt} onChange={(e) => setNewPackagedAt(e.target.value)} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-best-before">Hạn sử dụng</label>
                    <input id="new-batch-best-before" type="date" value={newBestBefore} onChange={(e) => setNewBestBefore(e.target.value)} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-lotus">Vùng đầm sen nguyên liệu (SSOT Bản đồ)</label>
                    <input id="new-batch-lotus" list="senova-lotus-regions-list" value={newLotusRegion} onChange={(e) => setNewLotusRegion(e.target.value)} placeholder="An Giang" />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-tea">Vùng trà nền (SSOT Bản đồ)</label>
                    <input id="new-batch-tea" list="senova-tea-regions-list" value={newTeaRegion} onChange={(e) => setNewTeaRegion(e.target.value)} placeholder="Lâm Đồng" />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-season">Mùa vụ thu hái</label>
                    <input id="new-batch-season" value={newHarvestSeason} onChange={(e) => setNewHarvestSeason(e.target.value)} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-facility">Xưởng chế tác & QA (điểm hội tụ trên Bản đồ)</label>
                    <input id="new-batch-facility" list="senova-regions-list" value={newFacility} onChange={(e) => setNewFacility(e.target.value)} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-type">Mô tả cấu trúc dòng trà (SSOT)</label>
                    <input id="new-batch-type" list="senova-tea-types-list" value={newTeaType} onChange={(e) => setNewTeaType(e.target.value)} />
                  </div>
                  <div className="adminField">
                    <label htmlFor="new-batch-weight">Quy cách & định lượng bao bì</label>
                    <input id="new-batch-weight" value={newNetWeight} onChange={(e) => setNewNetWeight(e.target.value)} />
                  </div>
                  <div className="adminField adminField--full">
                    <label htmlFor="new-batch-method">Phương pháp ướp & định hương (SSOT)</label>
                    <input id="new-batch-method" list="senova-craft-methods-list" value={newProcessingMethod} onChange={(e) => setNewProcessingMethod(e.target.value)} />
                  </div>
                </div>
                <div className="adminFormActions">
                  <button type="button" className="adminButton adminButton--ghost" onClick={() => setShowCreateBatch(false)}>Hủy</button>
                  <button type="submit" className="adminButton adminButton--primary" disabled={busy}>Lưu lô bản nháp</button>
                </div>
              </div>
            </form>
          ) : null}

          <div className="adminGrid">
            <section className="adminCard">
              <div className="adminCard__header">
                <div>
                  <h2>Danh mục lô sản xuất</h2>
                  <p>Chọn một lô để quản lý sự kiện hành trình, phê duyệt QA và phát hành mã tem</p>
                </div>
              </div>
              <div className="adminToolbar">
                <div className="adminSearch">
                  <Search size={15} />
                  <input aria-label="Tìm mã lô" placeholder="Tìm mã lô..." value={batchQuery} onChange={(e) => setBatchQuery(e.target.value)} />
                </div>
                <select className="adminSelect" aria-label="Lọc trạng thái lô" value={batchStatusFilter} onChange={(e) => setBatchStatusFilter(e.target.value)}>
                  <option value="">Mọi trạng thái</option>
                  <option value="draft">Bản nháp (draft)</option>
                  <option value="approved">Đã duyệt (approved)</option>
                  <option value="distributed">Đang phân phối</option>
                  <option value="recalled">Đã thu hồi (recalled)</option>
                </select>
              </div>
              <div className="adminCard__body adminCard__body--flush">
                {batches.length ? (
                  <div className="adminTableWrap">
                    <table className="adminTable">
                      <thead>
                        <tr>
                          <th>Mã lô</th>
                          <th>Sản phẩm</th>
                          <th>Trạng thái</th>
                          <th>Đơn vị (Kích hoạt/Tổng)</th>
                          <th>Neo bằng chứng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batches.map((item) => (
                          <tr
                            key={item.id}
                            onClick={() => { void handleSelectBatch(item.id); }}
                            style={item.id === selectedBatchId ? { background: "#eef6f1" } : undefined}
                          >
                            <td>
                              <button type="button" className="adminButton adminButton--text" style={{ padding: 0, fontWeight: 800 }}>
                                {item.batchCode}
                              </button>
                              <div style={{ fontSize: 10, color: "#66736d" }}>Rev #{item.revision} · {item.eventCount} sự kiện</div>
                            </td>
                            <td>{item.productSlug}</td>
                            <td><span className={badgeClass(item.status)}>{item.status}</span></td>
                            <td>{item.unitCounts.activated} / {item.unitCounts.total}</td>
                            <td><span className={badgeClass(item.anchorStatus)}>{item.anchorStatus}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="Chưa có lô truy xuất" description="Nhấn Tạo lô sản xuất để khởi tạo hồ sơ lô đầu tiên." />
                )}
              </div>
            </section>

            <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
              {batchDetail ? (
                <>
                  <section className="adminCard">
                    <div className="adminCard__header">
                      <div>
                        <h2>Chi tiết lô {batchDetail.batchCode}</h2>
                        <p>{batchDetail.publicVisibility ? "Đang công khai tại /trace/" + batchDetail.batchCode : "Chưa công khai — cần phê duyệt QA"}</p>
                      </div>
                      <span className={badgeClass(batchDetail.status)}>{batchDetail.status}</span>
                    </div>
                    <div className="adminCard__body">
                      <ul className="adminMetaList">
                        <li><span>Sản phẩm</span><strong>{batchDetail.productSlug} ({batchDetail.contentVersion || "v1"})</strong></li>
                        <li><span>Ngày sản xuất</span><strong>{batchDetail.productionDate ? formatDate(batchDetail.productionDate) : "Chưa đặt"}</strong></li>
                        <li><span>Đóng gói</span><strong>{batchDetail.packagedAt ? formatDate(batchDetail.packagedAt, true) : "Đang cập nhật"}</strong></li>
                        <li><span> Thống kê đơn vị</span><strong>{batchDetail.unitCounts.total} tổng · {batchDetail.unitCounts.distributed} phân phối · {batchDetail.unitCounts.activated} kích hoạt · {batchDetail.unitCounts.risk} rủi ro</strong></li>
                        <li><span>Root Hash mới nhất</span><strong>{batchDetail.anchoredRootHash ? `${batchDetail.anchoredRootHash.slice(0, 24)}…` : "Chưa neo"}</strong></li>
                      </ul>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                        {batchDetail.publicVisibility ? (
                          <Link className="adminButton adminButton--ghost" href={`/trace/${encodeURIComponent(batchDetail.batchCode)}`}>
                            <ExternalLink size={14} /> Xem trang công khai
                          </Link>
                        ) : null}
                        {canApproveBatch && batchDetail.status === "draft" ? (
                          <button type="button" className="adminButton adminButton--primary" disabled={busy} onClick={() => setConfirmApproveOpen(true)}>
                            <ShieldCheck size={15} /> Phê duyệt & Công khai lô
                          </button>
                        ) : null}
                        {canWriteLedger && ["approved", "distributed", "recalled"].includes(batchDetail.status) ? (
                          <button type="button" className="adminButton adminButton--secondary" disabled={busy} onClick={() => { void handleAnchorBatch(); }}>
                            <Anchor size={15} /> Neo lại bằng chứng
                          </button>
                        ) : null}
                        {canRecall && batchDetail.status !== "recalled" && batchDetail.status !== "void" ? (
                          <button type="button" className="adminButton adminButton--danger" disabled={busy} onClick={() => setConfirmRecallOpen(true)}>
                            <ShieldAlert size={15} /> Thu hồi lô
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </section>

                  {canIssueSecrets && ["approved", "distributed"].includes(batchDetail.status) ? (
                    <section className="adminCard">
                      <div className="adminCard__header">
                        <div>
                          <h2>Phát hành mã định danh đơn vị</h2>
                          <p>Sinh cặp mã công khai QR + mã bí mật dưới tem (chỉ xuất CSV 1 lần)</p>
                        </div>
                      </div>
                      <div className="adminCard__body">
                        <form onSubmit={(e) => { void handleIssueUnits(e); }} className="adminFormGrid">
                          <div className="adminField">
                            <label htmlFor="issue-qty">Số lượng đơn vị (1–5000)</label>
                            <input id="issue-qty" type="number" min={1} max={5000} value={issueQuantity} onChange={(e) => setIssueQuantity(Number(e.target.value))} required />
                          </div>
                          <div className="adminField">
                            <label htmlFor="issue-profile">Cấu hình tem</label>
                            <input id="issue-profile" value={issueProfile} onChange={(e) => setIssueProfile(e.target.value)} />
                          </div>
                          <div className="adminField adminField--full">
                            <button type="submit" className="adminButton adminButton--primary" disabled={busy}>
                              Phát hành & Tạo file CSV nhà in
                            </button>
                          </div>
                        </form>

                        {issuedExport && issuedExport.batchCode === batchDetail.batchCode ? (
                          <div style={{ marginTop: 14, padding: 14, borderRadius: 10, background: "#f8f0df", border: "1px solid #e6d3a7" }}>
                            <strong style={{ display: "block", fontSize: 12 }}>Đã sinh {issuedExport.result.quantity} bộ mã cho lô {issuedExport.batchCode}</strong>
                            <p style={{ margin: "6px 0 10px", fontSize: 11, color: "#5f4818" }}>{issuedExport.result.warning}</p>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <button type="button" className="adminButton adminButton--primary" onClick={() => downloadCsvOnce(issuedExport.batchCode, issuedExport.result.csv)}>
                                <Download size={14} /> Tải CSV mã bí mật
                              </button>
                              <button type="button" className="adminButton adminButton--ghost" onClick={() => setIssuedExport(null)}>
                                Đã lưu an toàn · Xóa khỏi màn hình
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </section>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          {batchDetail ? (
            <div className="adminGrid" style={{ marginTop: 20 }}>
              <section className="adminCard">
                <div className="adminCard__header">
                  <div>
                    <h2>Nhật ký hành trình lô ({batchDetail.events.length})</h2>
                    <p>Các sự kiện được băm SHA-256 và đưa vào gói bằng chứng bất biến của lô</p>
                  </div>
                </div>
                <div className="adminCard__body">
                  {batchDetail.events.length ? (
                    <ul className="adminActivityList">
                      {batchDetail.events.map((ev) => (
                        <li key={ev.id}>
                          <span className="adminActivityList__icon"><CheckCircle2 size={15} /></span>
                          <div>
                            <strong>{ev.title} <span className={badgeClass(ev.status)} style={{ marginLeft: 6 }}>{ev.status}</span></strong>
                            <p>{formatDate(ev.occurredAt, true)}{ev.locationCode ? ` · ${ev.locationCode}` : ""}{ev.actorOrg ? ` · ${ev.actorOrg}` : ""}</p>
                            <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 9 }}>{ev.payloadHash}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState title="Chưa có sự kiện hành trình" description="Cần ít nhất 1 sự kiện hành trình trước khi phê duyệt công khai lô." />
                  )}
                </div>
              </section>

              {canWriteBatch ? (
                <form className="adminCard" onSubmit={(e) => { void handleAddEvent(e); }}>
                  <div className="adminCard__header">
                    <div>
                      <h2>Thêm sự kiện hành trình</h2>
                      <p>Ghi nhận mốc thu hái, ướp hương, sấy, kiểm định hoặc đóng gói</p>
                    </div>
                  </div>
                  <div className="adminCard__body">
                    <div className="adminFormGrid">
                      <div className="adminField adminField--full">
                        <label htmlFor="ev-preset">Loại sự kiện</label>
                        <select
                          id="ev-preset"
                          value={eventType}
                          onChange={(e) => {
                            const next = e.target.value;
                            setEventType(next);
                            const preset = EVENT_PRESETS.find((item) => item.value === next);
                            if (preset) setEventTitle(preset.defaultTitle);
                          }}
                        >
                          {EVENT_PRESETS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </select>
                      </div>
                      <div className="adminField adminField--full">
                        <label htmlFor="ev-title">Tiêu đề hiển thị công khai <span>*</span></label>
                        <input id="ev-title" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required />
                      </div>
                      <div className="adminField">
                        <label htmlFor="ev-time">Thời điểm xảy ra <span>*</span></label>
                        <input id="ev-time" type="datetime-local" value={eventOccurredAt} onChange={(e) => setEventOccurredAt(e.target.value)} required />
                      </div>
                      <div className="adminField">
                        <label htmlFor="ev-loc">Địa điểm / Vùng thực hiện</label>
                        <input id="ev-loc" list="senova-regions-list" value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} placeholder="An Giang / Lâm Đồng / TP. Hồ Chí Minh" />
                      </div>
                      <div className="adminField adminField--full">
                        <label htmlFor="ev-actor">Đơn vị thực hiện</label>
                        <input id="ev-actor" value={eventActor} onChange={(e) => setEventActor(e.target.value)} />
                      </div>
                      <div className="adminField">
                        <label htmlFor="ev-temp">Nhiệt độ kiểm soát (°C)</label>
                        <input id="ev-temp" value={eventTempC} onChange={(e) => setEventTempC(e.target.value)} placeholder="VD: 44" />
                      </div>
                      <div className="adminField">
                        <label htmlFor="ev-moisture">Độ ẩm đo thực tế (%)</label>
                        <input id="ev-moisture" value={eventMoisture} onChange={(e) => setEventMoisture(e.target.value)} placeholder="VD: 4.6" />
                      </div>
                      <div className="adminField adminField--full">
                        <label htmlFor="ev-note">Thông số / Ghi chú kiểm định</label>
                        <textarea id="ev-note" value={eventNote} onChange={(e) => setEventNote(e.target.value)} placeholder="Phương pháp thu hái, cảm quan hương đầu, điều kiện vận chuyển..." />
                      </div>
                    </div>
                    <div className="adminFormActions">
                      <button type="submit" className="adminButton adminButton--primary" disabled={busy}>Ghi nhận sự kiện</button>
                    </div>
                  </div>
                </form>
              ) : null}
            </div>
          ) : null}

          {batchDetail ? (
            <div className="adminGrid" style={{ marginTop: 20 }}>
              <section className="adminCard">
                <div className="adminCard__header">
                  <div>
                    <h2>Chứng từ & Biên bản Kiểm định ({batchDetail.documents.length})</h2>
                    <p>Mã băm SHA-256 của phiếu kiểm nghiệm được gộp vào Root Hash trên sổ cái mà không lộ tệp nội bộ</p>
                  </div>
                </div>
                <div className="adminCard__body">
                  {batchDetail.documents.length ? (
                    <ul className="adminActivityList">
                      {batchDetail.documents.map((doc) => (
                        <li key={doc.id}>
                          <span className="adminActivityList__icon"><FileCheck2 size={15} /></span>
                          <div>
                            <strong>{doc.documentType}</strong>
                            <p>{doc.issuedBy || "Senova QA"}{doc.issuedAt ? ` · ${formatDate(doc.issuedAt)}` : ""}</p>
                            <p style={{ fontFamily: "ui-monospace, monospace", fontSize: 9 }}>{doc.sha256}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState title="Chưa đính kèm chứng từ riêng" description="Đính kèm biên bản cảm quan, kiểm tra độ ẩm hoặc phiếu kiểm nghiệm COA cho lô." />
                  )}
                </div>
              </section>

              {canWriteBatch ? (
                <form className="adminCard" onSubmit={(e) => { void handleAddDocument(e); }}>
                  <div className="adminCard__header">
                    <div>
                      <h2>Đính kèm biên bản kiểm định (SHA-256)</h2>
                      <p>Chọn tệp PDF/Ảnh để trình duyệt tự tính mã băm SHA-256 cục bộ</p>
                    </div>
                  </div>
                  <div className="adminCard__body">
                    <div className="adminFormGrid">
                      <div className="adminField">
                        <label htmlFor="doc-type">Loại chứng từ</label>
                        <select id="doc-type" value={docType} onChange={(e) => setDocType(e.target.value)}>
                          <option value="SENSORY_AND_MOISTURE_QA">SENSORY_AND_MOISTURE_QA · Biên bản Cảm quan & Độ ẩm</option>
                          <option value="COA_MICROBIOLOGY">COA_MICROBIOLOGY · Phiếu Kiểm nghiệm Vi sinh & Kim loại nặng</option>
                          <option value="PESTICIDE_RESIDUE_SCREEN">PESTICIDE_RESIDUE_SCREEN · Kiểm soát Dư lượng Nông dược</option>
                          <option value="FOOD_CONTACT_PACKAGING">FOOD_CONTACT_PACKAGING · Chứng nhận Bao bì An toàn Thực phẩm</option>
                          <option value="HACCP_ISO22000">HACCP_ISO22000 · Hồ sơ Hệ thống Quản lý An toàn</option>
                        </select>
                      </div>
                      <div className="adminField">
                        <label htmlFor="doc-issuer">Đơn vị cấp / Phòng thử nghiệm</label>
                        <input id="doc-issuer" value={docIssuer} onChange={(e) => setDocIssuer(e.target.value)} />
                      </div>
                      <div className="adminField">
                        <label htmlFor="doc-file">Chọn tệp chứng từ để băm SHA-256 tại máy</label>
                        <input id="doc-file" type="file" onChange={(e) => { void handleHashLocalFile(e); }} />
                      </div>
                      <div className="adminField">
                        <label htmlFor="doc-ref">Mã tham chiếu biên bản</label>
                        <input id="doc-ref" value={docRefCode} onChange={(e) => setDocRefCode(e.target.value)} placeholder="QA-2026-PP01" />
                      </div>
                      <div className="adminField adminField--full">
                        <label htmlFor="doc-sha">Mã băm SHA-256 của chứng từ <span>*</span></label>
                        <input id="doc-sha" value={docSha256} onChange={(e) => setDocSha256(e.target.value)} placeholder="sha256:..." required minLength={16} />
                      </div>
                    </div>
                    <div className="adminFormActions">
                      <button type="submit" className="adminButton adminButton--primary" disabled={busy}>Đính kèm chứng từ vào lô</button>
                    </div>
                  </div>
                </form>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "units" ? (
        <div className="adminGrid">
          <section className="adminCard">
            <div className="adminCard__header">
              <div>
                <h2>Danh bạ đơn vị sản phẩm</h2>
                <p>Theo dõi vòng đời in tem → đóng gói → phân phối → kích hoạt (không lưu/hiển thị mã bí mật)</p>
              </div>
              <button type="button" className="adminButton adminButton--ghost" onClick={() => { void refreshUnits(); }}>
                <RefreshCw size={14} /> Làm mới
              </button>
            </div>
            <div className="adminToolbar">
              <div className="adminSearch">
                <Search size={15} />
                <input aria-label="Tìm mã công khai" placeholder="Tìm public code..." value={unitQuery} onChange={(e) => setUnitQuery(e.target.value)} />
              </div>
              <select className="adminSelect" aria-label="Lọc theo lô" value={unitBatchFilter} onChange={(e) => setUnitBatchFilter(e.target.value)}>
                <option value="">Tất cả lô</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode}</option>)}
              </select>
              <select className="adminSelect" aria-label="Lọc trạng thái đơn vị" value={unitStatusFilter} onChange={(e) => setUnitStatusFilter(e.target.value)}>
                <option value="">Mọi trạng thái</option>
                <option value="generated">generated (Mới sinh)</option>
                <option value="printed">printed (Đã in)</option>
                <option value="packed">packed (Đã đóng gói)</option>
                <option value="distributed">distributed (Đã phân phối)</option>
                <option value="activated">activated (Đã kích hoạt)</option>
                <option value="recalled">recalled (Thu hồi)</option>
                <option value="void">void (Đã hủy)</option>
              </select>
            </div>
            <div className="adminCard__body adminCard__body--flush">
              {units.length ? (
                <div className="adminTableWrap">
                  <table className="adminTable">
                    <thead>
                      <tr>
                        <th>Mã công khai</th>
                        <th>Lô</th>
                        <th>Trạng thái</th>
                        <th>Quét / Rủi ro</th>
                        <th>Thao tác kho</th>
                      </tr>
                    </thead>
                    <tbody>
                      {units.map((u) => {
                        const nextStep = NEXT_TRANSITION[u.status];
                        const canVoid = ["generated", "printed", "packed"].includes(u.status);
                        return (
                          <tr key={u.id}>
                            <td>
                              <strong>{u.publicCode}</strong>
                              <div>
                                <Link className="adminTable__link" href={`/trace/${encodeURIComponent(u.publicCode)}`}>Mở trang truy xuất</Link>
                              </div>
                            </td>
                            <td>{u.batchCode}</td>
                            <td><span className={badgeClass(u.status)}>{u.status}</span></td>
                            <td>
                              {u.scanCount} lượt · <span className={badgeClass(u.riskLevel)}>{u.riskLevel} ({u.riskScore})</span>
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                {canWriteUnits && nextStep ? (
                                  <button type="button" className="adminButton adminButton--secondary" disabled={busy} onClick={() => { void handleSingleTransition(u, nextStep.action); }}>
                                    {nextStep.label}
                                  </button>
                                ) : null}
                                {canWriteUnits && canVoid ? (
                                  <button type="button" className="adminButton adminButton--ghost" disabled={busy} onClick={() => setVoidTarget(u)}>
                                    Hủy (Void)
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="Chưa có đơn vị sản phẩm" description="Phát hành mã đơn vị từ một lô đã phê duyệt ở tab Lô sản xuất." />
              )}
            </div>
          </section>

          {canWriteUnits ? (
            <section className="adminCard">
              <div className="adminCard__header">
                <div>
                  <h2>Chuyển trạng thái hàng loạt</h2>
                  <p>Hỗ trợ kiểm tra thử (Dry-run) danh sách mã máy quét kho trước khi xác nhận</p>
                </div>
              </div>
              <div className="adminCard__body">
                <div className="adminField">
                  <label htmlFor="bulk-action">Bước chuyển trạng thái</label>
                  <select id="bulk-action" value={bulkAction} onChange={(e) => { setBulkAction(e.target.value as TraceTransitionAction); setBulkPreview(null); }}>
                    <option value="mark-printed">generated → printed (Xác nhận đã in tem)</option>
                    <option value="mark-packed">printed → packed (Xác nhận đã dán tem đóng gói)</option>
                    <option value="mark-distributed">packed → distributed (Xuất kho phân phối)</option>
                  </select>
                </div>
                <div className="adminField" style={{ marginTop: 12 }}>
                  <label htmlFor="bulk-codes">Danh sách mã công khai (mỗi dòng hoặc cách dấu phẩy)</label>
                  <textarea id="bulk-codes" value={bulkCodesText} onChange={(e) => { setBulkCodesText(e.target.value); setBulkPreview(null); }} placeholder="U7K9M4C8Q2&#10;A9B8C7D6E5" />
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                  <button type="button" className="adminButton adminButton--secondary" disabled={busy} onClick={() => { void handleBulkTransition(true); }}>
                    1. Kiểm tra thử (Dry-run)
                  </button>
                  <button type="button" className="adminButton adminButton--primary" disabled={busy || !bulkPreview || bulkPreview.validCount === 0} onClick={() => { void handleBulkTransition(false); }}>
                    2. Áp dụng ({bulkPreview?.validCount ?? 0} mã hợp lệ)
                  </button>
                </div>

                {bulkPreview ? (
                  <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "#f4f7f5", fontSize: 12 }}>
                    <strong>Kết quả {bulkPreview.dryRun ? "kiểm tra thử" : "cập nhật"}:</strong> {bulkPreview.validCount}/{bulkPreview.totalRequested} hợp lệ
                    {bulkPreview.invalidCount > 0 ? (
                      <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "#a53c32" }}>
                        {bulkPreview.invalid.slice(0, 10).map((item) => (
                          <li key={item.publicCode}>{item.publicCode}: {item.reason}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                {voidTarget ? (
                  <div style={{ marginTop: 18, padding: 14, borderRadius: 10, border: "1px solid #e3c2be", background: "#fff5f4" }}>
                    <strong style={{ fontSize: 12 }}>Hủy mã đơn vị {voidTarget.publicCode}</strong>
                    <div className="adminField" style={{ marginTop: 8 }}>
                      <label htmlFor="void-reason">Lý do hủy mã</label>
                      <input id="void-reason" value={voidReason} onChange={(e) => setVoidReason(e.target.value)} />
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button type="button" className="adminButton adminButton--danger" disabled={busy} onClick={() => { void handleConfirmVoid(); }}>Xác nhận hủy mã</button>
                      <button type="button" className="adminButton adminButton--ghost" onClick={() => setVoidTarget(null)}>Đóng</button>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {tab === "risk" ? (
        <div className="adminGrid">
          <section className="adminCard">
            <div className="adminCard__header">
              <div>
                <h2>Hàng đợi rà soát bất thường</h2>
                <p>Các đơn vị bị quét trước khi xuất kho hoặc nhập sai mã bí mật nhiều lần</p>
              </div>
              <button type="button" className="adminButton adminButton--ghost" onClick={() => { void refreshRiskQueue(); }}>
                <RefreshCw size={14} /> Làm mới
              </button>
            </div>
            <div className="adminCard__body adminCard__body--flush">
              {riskUnits.length ? (
                <div className="adminTableWrap">
                  <table className="adminTable">
                    <thead>
                      <tr>
                        <th>Mã công khai</th>
                        <th>Lô</th>
                        <th>Trạng thái</th>
                        <th>Điểm rủi ro</th>
                        <th>Lượt quét / Thiết bị</th>
                        <th>Xử lý</th>
                      </tr>
                    </thead>
                    <tbody>
                      {riskUnits.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.publicCode}</strong></td>
                          <td>{u.batchCode}</td>
                          <td><span className={badgeClass(u.status)}>{u.status}</span></td>
                          <td><span className={badgeClass(u.riskLevel)}>{u.riskLevel} · {u.riskScore}đ</span></td>
                          <td>{u.scanCount} lượt · {u.uniqueClientCount} client</td>
                          <td>
                            {canReviewRisk ? (
                              <button type="button" className="adminButton adminButton--secondary" onClick={() => setRiskTarget(u)}>
                                Rà soát
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="Không có cảnh báo rủi ro" description="Hiện chưa có đơn vị sản phẩm nào vượt ngưỡng cảnh báo quét hoặc kích hoạt bất thường." />
              )}
            </div>
          </section>

          {riskTarget && canReviewRisk ? (
            <form className="adminCard" onSubmit={(e) => { void handleSubmitRiskReview(e); }}>
              <div className="adminCard__header">
                <div>
                  <h2>Quyết định rà soát · {riskTarget.publicCode}</h2>
                  <p>Mức hiện tại: {riskTarget.riskLevel} ({riskTarget.riskScore} điểm)</p>
                </div>
              </div>
              <div className="adminCard__body">
                <div className="adminField">
                  <label htmlFor="risk-decision">Quyết định nghiệp vụ</label>
                  <select id="risk-decision" value={riskDecision} onChange={(e) => setRiskDecision(e.target.value as TraceRiskDecision)}>
                    <option value="clear-false-positive">Xóa cảnh báo nhầm → Chuyển Activated / Normal</option>
                    <option value="mark-recheck">Giữ trạng thái Cần kiểm tra thêm (Recheck)</option>
                    <option value="confirm-misuse">Xác nhận mã bị lạm dụng (Compromised)</option>
                  </select>
                </div>
                <div className="adminField" style={{ marginTop: 12 }}>
                  <label htmlFor="risk-reason">Biên bản / Lý do rà soát <span>*</span></label>
                  <textarea id="risk-reason" value={riskReason} onChange={(e) => setRiskReason(e.target.value)} required minLength={3} placeholder="Ví dụ: Khách hàng xác nhận đã quét lại trên điện thoại thứ hai trong gia đình..." />
                </div>
                <div className="adminFormActions">
                  <button type="button" className="adminButton adminButton--ghost" onClick={() => setRiskTarget(null)}>Hủy</button>
                  <button type="submit" className="adminButton adminButton--primary" disabled={busy}>Lưu quyết định</button>
                </div>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {tab === "ledger" && canWriteLedger ? (
        <div style={{ display: "grid", gap: 20 }}>
          <section className="adminCard">
            <div className="adminCard__header">
              <div>
                <h2>Hàng đợi đồng bộ Ledger Outbox</h2>
                <p>Đảm bảo các sự kiện phê duyệt lô, thu hồi và kích hoạt đơn vị được neo hash đầy đủ</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="adminButton adminButton--ghost" onClick={() => { void refreshLedger(); }}>
                  <RefreshCw size={14} /> Tải lại
                </button>
                <button type="button" className="adminButton adminButton--primary" disabled={busy} onClick={() => { void handleProcessOutbox(); }}>
                  <Anchor size={14} /> Đồng bộ Outbox ngay
                </button>
              </div>
            </div>
            <div className="adminCard__body adminCard__body--flush">
              {outbox.length ? (
                <div className="adminTableWrap">
                  <table className="adminTable">
                    <thead>
                      <tr>
                        <th>Đối tượng</th>
                        <th>Revision</th>
                        <th>Trạng thái</th>
                        <th>Số lần thử</th>
                        <th>Lỗi gần nhất</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {outbox.map((job) => (
                        <tr key={job.id}>
                          <td>{job.aggregateType} · <code>{job.aggregateId.slice(0, 8)}</code></td>
                          <td>#{job.revision}</td>
                          <td><span className={badgeClass(job.status)}>{job.status}</span></td>
                          <td>{job.attempts}</td>
                          <td>{job.lastError || "—"}</td>
                          <td>
                            {["pending", "failed"].includes(job.status) ? (
                              <button type="button" className="adminButton adminButton--secondary" disabled={busy} onClick={() => { void handleRetryJob(job.id); }}>
                                Thử lại
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="Hàng đợi trống" description="Chưa có tác vụ neo bằng chứng nào trong hàng đợi." />
              )}
            </div>
          </section>

          <section className="adminCard">
            <div className="adminCard__header">
              <div>
                <h2>Sổ cái bằng chứng đã neo ({anchors.length})</h2>
                <p>Bản ghi rootHash bất biến trên Database Ledger hoặc Smart Contract TraceAnchor (EVM)</p>
              </div>
            </div>
            <div className="adminCard__body adminCard__body--flush">
              {anchors.length ? (
                <div className="adminTableWrap">
                  <table className="adminTable">
                    <thead>
                      <tr>
                        <th>Thực thể</th>
                        <th>Rev</th>
                        <th>Mạng</th>
                        <th>Root Hash</th>
                        <th>Transaction ID</th>
                        <th>Xác nhận lúc</th>
                      </tr>
                    </thead>
                    <tbody>
                      {anchors.map((a) => (
                        <tr key={a.id}>
                          <td>{a.entityType} · <code>{(a.entityId ?? "").slice(0, 8)}</code></td>
                          <td>#{a.revision}</td>
                          <td>{a.network}</td>
                          <td style={{ fontFamily: "ui-monospace, monospace", fontSize: 10 }}>{a.rootHash.slice(0, 26)}…</td>
                          <td style={{ fontFamily: "ui-monospace, monospace", fontSize: 10 }}>{a.transactionId ? `${a.transactionId.slice(0, 24)}…` : "—"}</td>
                          <td>{a.confirmedAt ? formatDate(a.confirmedAt, true) : a.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="Chưa có bằng chứng neo" description="Bằng chứng sẽ xuất hiện ngay sau khi lô được phê duyệt hoặc đơn vị được kích hoạt." />
              )}
            </div>
          </section>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmApproveOpen}
        title={`Phê duyệt công khai lô ${batchDetail?.batchCode ?? ""}?`}
        description="Lô sẽ hiển thị công khai tại /trace, cho phép phát hành mã định danh đơn vị và tạo bằng chứng băm bất biến đầu tiên trên Ledger."
        confirmLabel="Phê duyệt & Neo bằng chứng"
        onCancel={() => setConfirmApproveOpen(false)}
        onConfirm={() => { void handleApproveBatch(); }}
      />

      {confirmRecallOpen && batchDetail ? (
        <div className="adminModalBackdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setConfirmRecallOpen(false)}>
          <div className="adminModal" role="alertdialog" aria-modal="true" aria-labelledby="recall-dialog-title">
            <h2 id="recall-dialog-title">Thu hồi khẩn cấp lô {batchDetail.batchCode}</h2>
            <p>Toàn bộ đơn vị thuộc lô sẽ chuyển sang trạng thái Thu hồi, khóa kích hoạt và hiển thị cảnh báo khẩn cấp ở đầu trang truy xuất.</p>
            <div style={{ display: "grid", gap: 10, textAlign: "left", marginTop: 12 }}>
              <div className="adminField">
                <label htmlFor="recall-code">Mã lý do <span>*</span></label>
                <input id="recall-code" value={recallReason} onChange={(e) => setRecallReason(e.target.value)} required />
              </div>
              <div className="adminField">
                <label htmlFor="recall-msg">Thông báo công khai cho khách hàng <span>*</span></label>
                <textarea id="recall-msg" value={recallMessage} onChange={(e) => setRecallMessage(e.target.value)} required />
              </div>
              <div className="adminField">
                <label htmlFor="recall-note">Ghi chú nội bộ</label>
                <input id="recall-note" value={recallNote} onChange={(e) => setRecallNote(e.target.value)} />
              </div>
            </div>
            <div className="adminModal__actions">
              <button type="button" className="adminButton adminButton--ghost" onClick={() => setConfirmRecallOpen(false)}>Hủy</button>
              <button type="button" className="adminButton adminButton--danger" disabled={busy} onClick={() => { void handleRecallBatch(); }}>Xác nhận thu hồi lô</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
