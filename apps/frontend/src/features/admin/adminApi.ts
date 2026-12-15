import { getApiBaseUrl } from "@shared/api/config";
import type { ApiResponse } from "@shared/api/submissions";
import type {
  AdminDashboard,
  AdminProduct,
  AdminQrContent,
  AdminQrOverride,
  AdminSession,
  AdminTraceAnchor,
  AdminTraceBatchDetail,
  AdminTraceBatchSummary,
  AdminTraceBulkTransitionResult,
  AdminTraceIssueResult,
  AdminTraceOutboxJob,
  AdminTraceUnit,
  AdminUser,
  ProductStatus,
  QrRecord,
  QrStatus,
  Submission,
  SubmissionKind,
  SubmissionStatus,
  TraceRiskDecision,
  TraceTransitionAction,
} from "./types";

type ApiMeta = { page: number; pageSize: number; total: number };

export class AdminApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = "AdminApiError";
  }
}

let cachedCsrfToken = "";

function csrfToken() {
  if (cachedCsrfToken) return cachedCsrfToken;
  if (typeof document === "undefined") return "";
  const entry = document.cookie.split("; ").find((value) => value.startsWith("senova_admin_csrf="));
  return entry ? decodeURIComponent(entry.split("=").slice(1).join("=")) : "";
}

async function requestEnvelope<T>(path: string, init?: RequestInit): Promise<{ data: T; meta?: ApiMeta }> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.method && init.method !== "GET" ? { "X-CSRF-Token": csrfToken() } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new AdminApiError("NETWORK_ERROR", "Không kết nối được máy chủ.", 0);
  }
  let result: ApiResponse<T> & { meta?: ApiMeta };
  try {
    result = (await response.json()) as ApiResponse<T> & { meta?: ApiMeta };
  } catch {
    throw new AdminApiError(
      response.status === 404 ? "API_NOT_CONFIGURED" : "INVALID_API_RESPONSE",
      response.status === 404
        ? "Admin API chưa được cấu hình hoặc không đúng địa chỉ."
        : "Máy chủ trả về phản hồi không hợp lệ.",
      response.status,
    );
  }
  if (!response.ok || !result.success || result.data === undefined) {
    const error = new AdminApiError(
      result.error?.code ?? "ADMIN_API_ERROR",
      result.error?.message ?? "Admin API request failed.",
      response.status,
    );
    if (response.status === 401) window.dispatchEvent(new Event("senova:admin-unauthorized"));
    throw error;
  }
  return { data: result.data, meta: result.meta };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  return (await requestEnvelope<T>(path, init)).data;
}

function resourceData(value: Record<string, unknown>) {
  const data = { ...value };
  delete data.id;
  delete data.version;
  delete data.updatedAt;
  return data;
}

async function refreshCsrfToken() {
  const result = await request<{ csrfToken: string }>("/auth/csrf");
  cachedCsrfToken = result.csrfToken;
}

export async function loginAdmin(email: string, password: string) {
  const session = await request<AdminSession>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  await refreshCsrfToken();
  return session;
}
export async function getAdminSession() {
  const session = await request<AdminSession>("/auth/me");
  await refreshCsrfToken();
  return session;
}
export async function logoutAdmin() {
  try {
    return await request<{ loggedOut: boolean }>("/auth/logout", { method: "POST", body: "{}" });
  } finally {
    cachedCsrfToken = "";
  }
}

export function listAdminProducts() { return request<AdminProduct[]>("/admin/products"); }
export type AdminMediaImage = { key: string; url: string; size: number };
export function listAdminMedia(cursor?: string) {
  return request<{ images: AdminMediaImage[]; nextCursor?: string }>(`/admin/media${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`);
}
export async function uploadAdminMedia(file: File) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${getApiBaseUrl()}/api/v1/admin/media`, {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": csrfToken() },
    body,
  });
  const result = await response.json() as ApiResponse<{ key: string; url: string; width: number; height: number }>;
  if (!response.ok || !result.success || !result.data) {
    throw new AdminApiError(result.error?.code ?? "MEDIA_UPLOAD_FAILED", result.error?.message ?? "Không tải được ảnh lên R2.", response.status);
  }
  return result.data;
}
export function getAdminProduct(id: string) { return request<AdminProduct>(`/admin/products/${encodeURIComponent(id)}`); }
export function saveAdminProduct(product: AdminProduct) {
  return request<AdminProduct>(`/admin/products/${encodeURIComponent(product.id)}`, {
    method: "PUT",
    body: JSON.stringify({ data: resourceData(product), expectedVersion: product.version }),
  });
}
export function setAdminProductStatus(id: string, status: ProductStatus, expectedVersion: number) {
  return request<AdminProduct>(`/admin/products/${encodeURIComponent(id)}/status`, {
    method: "POST", body: JSON.stringify({ status, expectedVersion }),
  });
}

export function listAdminQr() { return request<QrRecord[]>("/admin/qr"); }
export function getAdminQr(code: string) { return request<QrRecord>(`/admin/qr/${encodeURIComponent(code)}`); }
export function saveAdminQr(record: QrRecord) {
  return request<QrRecord>(`/admin/qr/${encodeURIComponent(record.code)}`, {
    method: "PUT",
    body: JSON.stringify({ data: resourceData(record), expectedVersion: record.version }),
  });
}
export function setAdminQrStatus(code: string, status: QrStatus, expectedVersion: number) {
  return request<QrRecord>(`/admin/qr/${encodeURIComponent(code)}/status`, {
    method: "POST", body: JSON.stringify({ status, expectedVersion }),
  });
}

export async function listAdminSubmissions(params: {
  status?: SubmissionStatus; kind?: SubmissionKind; q?: string; page?: number; pageSize?: number;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== "") query.set(key, String(value)); });
  return requestEnvelope<Submission[]>(`/admin/submissions?${query}`);
}
export function getAdminSubmission(id: string) { return request<Submission>(`/admin/submissions/${encodeURIComponent(id)}`); }
export type AdminQuote = {
  status: "sent" | "accepted" | "cancelled";
  version: number;
  items: { productId: string; variantId: string; quantity: number; unitPrice: number; lineTotal: number }[];
  totalAmount: number;
  shippingAmount: number;
  expiresAt: string;
  expired: boolean;
};
export type AdminOrder = {
  id: string;
  submissionId: string;
  customerName: string;
  customerEmail: string;
  status: "pending_confirmation" | "confirmed" | "preparing" | "shipped" | "delivered" | "cancelled";
  paymentMethod: "COD" | "BANK_TRANSFER";
  paymentStatus: "unpaid" | "paid" | "refunded";
  totalAmount: number;
  currency: "VND";
  createdAt: string;
};
export function getAdminQuote(id: string) { return request<AdminQuote | null>(`/admin/submissions/${encodeURIComponent(id)}/quote`); }
export function sendAdminQuote(id: string, payload: { unitPrices: Record<string, number>; shippingAmount: number; stockConfirmed: boolean; note: string; expiresDays: number }) {
  return request<AdminQuote>(`/admin/submissions/${encodeURIComponent(id)}/quote`, { method: "POST", body: JSON.stringify(payload) });
}
export function listAdminOrders() { return request<AdminOrder[]>("/admin/orders"); }
export type AdminNotification = { id: string; eventType: string; channel: "email" | "zalo"; recipient: string; status: "pending" | "sending" | "sent" | "failed"; attempts: number; lastError: string | null; createdAt: string; updatedAt: string };
export function listAdminNotifications() { return request<AdminNotification[]>("/admin/notifications"); }
export function retryAdminNotification(id: string) { return request<{ id: string; status: string }>(`/admin/notifications/${encodeURIComponent(id)}/retry`, { method: "POST" }); }
export function updateAdminOrder(id: string, payload: { status: AdminOrder["status"]; paymentStatus: AdminOrder["paymentStatus"]; note: string }) {
  return request<AdminOrder>(`/admin/orders/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) });
}
export function setAdminSubmissionStatus(id: string, status: SubmissionStatus) {
  return request<{ status: SubmissionStatus }>(`/admin/submissions/${encodeURIComponent(id)}/status`, {
    method: "PATCH", body: JSON.stringify({ status }),
  });
}
export function assignAdminSubmission(id: string, assigneeId?: string) {
  return request<{ assignedTo?: string }>(`/admin/submissions/${encodeURIComponent(id)}/assign`, {
    method: "POST", body: JSON.stringify({ assigneeId: assigneeId || null }),
  });
}
export function addAdminSubmissionNote(id: string, note: string) {
  return request<{ created: boolean }>(`/admin/submissions/${encodeURIComponent(id)}/activities`, {
    method: "POST", body: JSON.stringify({ note }),
  });
}
export function listAdminUsers() { return request<AdminUser[]>("/admin/users?status=active"); }

export function getAdminDashboard(params: { fromDate?: string; toDate?: string; timezone?: string; productSlug?: string; source?: string } = {}) {
  const query = new URLSearchParams({ timezone: params.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone });
  Object.entries(params).forEach(([key, value]) => { if (value) query.set(key, value); });
  return request<AdminDashboard>(`/admin/dashboard?${query}`);
}

export function listAdminQrContents() { return request<AdminQrContent[]>("/admin/qr-contents"); }
export function getAdminQrContent(product: string, version: string, locale: string) {
  return request<AdminQrContent>(`/admin/qr-contents/${encodeURIComponent(product)}/${encodeURIComponent(version)}/${encodeURIComponent(locale)}`);
}
export function saveAdminQrContent(content: AdminQrContent) {
  return request<AdminQrContent>(`/admin/qr-contents/${encodeURIComponent(content.productSlug)}/${encodeURIComponent(content.version)}/${content.locale}`, {
    method: "PUT", body: JSON.stringify({ data: resourceData(content) }),
  });
}
export function publishAdminQrContent(product: string, version: string, locale: string) {
  return request<AdminQrContent>(`/admin/qr-contents/${encodeURIComponent(product)}/${encodeURIComponent(version)}/${encodeURIComponent(locale)}/publish`, { method: "POST", body: "{}" });
}
export function listAdminQrOverrides() { return request<AdminQrOverride[]>("/admin/qr-overrides"); }
export function saveAdminQrOverride(override: AdminQrOverride) {
  return request<AdminQrOverride>(`/admin/qr-overrides/${encodeURIComponent(override.batchCode)}/${encodeURIComponent(override.productSlug)}/${encodeURIComponent(override.contentVersion)}`, {
    method: "PUT", body: JSON.stringify({ guidanceOverride: override.guidanceOverride, notice: override.notice }),
  });
}
export function setAdminQrOverrideStatus(override: AdminQrOverride, status: "active" | "disabled") {
  return request<AdminQrOverride>(`/admin/qr-overrides/${encodeURIComponent(override.batchCode)}/${encodeURIComponent(override.productSlug)}/${encodeURIComponent(override.contentVersion)}/status`, {
    method: "PATCH", body: JSON.stringify({ status }),
  });
}

export function listAdminTraceBatches(params: { productSlug?: string; status?: string; q?: string } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value) query.set(key, value); });
  const suffix = query.toString() ? `?${query}` : "";
  return request<AdminTraceBatchSummary[]>(`/admin/trace/batches${suffix}`);
}
export function getAdminTraceBatch(batchId: string) {
  return request<AdminTraceBatchDetail>(`/admin/trace/batches/${encodeURIComponent(batchId)}`);
}
export function createAdminTraceBatch(payload: {
  batchCode: string;
  productSlug: string;
  contentVersion?: string;
  productionDate?: string;
  packagedAt?: string;
  bestBefore?: string;
  sourceSummary: Record<string, unknown>;
}) {
  return request<AdminTraceBatchSummary>("/admin/trace/batches", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export function addAdminTraceBatchEvent(batchId: string, payload: {
  eventType: string;
  occurredAt: string;
  locationCode?: string;
  actorOrg?: string;
  payload: Record<string, unknown>;
}) {
  return request<{ id: string; eventType: string; payloadHash: string; occurredAt: string }>(
    `/admin/trace/batches/${encodeURIComponent(batchId)}/events`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}
export function addAdminTraceBatchDocument(batchId: string, payload: {
  documentType: string;
  sha256: string;
  issuedBy?: string;
  referenceCode?: string;
}) {
  return request<{ id: string; documentType: string; sha256: string; issuedBy?: string | null; issuedAt?: string | null }>(
    `/admin/trace/batches/${encodeURIComponent(batchId)}/documents`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}
export function approveAdminTraceBatch(batchId: string) {
  return request<AdminTraceBatchSummary>(`/admin/trace/batches/${encodeURIComponent(batchId)}/approve`, {
    method: "POST",
    body: "{}",
  });
}
export function anchorAdminTraceBatch(batchId: string) {
  return request<AdminTraceBatchSummary>(`/admin/trace/batches/${encodeURIComponent(batchId)}/anchor`, {
    method: "POST",
    body: "{}",
  });
}
export function recallAdminTraceBatch(batchId: string, payload: {
  reasonCode: string;
  publicMessage: string;
  internalNote?: string;
}) {
  return request<AdminTraceBatchSummary>(`/admin/trace/batches/${encodeURIComponent(batchId)}/recall`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export function issueAdminTraceUnits(batchId: string, payload: { quantity: number; codeProfile?: string }) {
  return request<AdminTraceIssueResult>(`/admin/trace/batches/${encodeURIComponent(batchId)}/units/issue`, {
    method: "POST",
    body: JSON.stringify({ quantity: payload.quantity, codeProfile: payload.codeProfile || "unit-v1", exportFormat: "csv" }),
  });
}
export function listAdminTraceUnits(params: {
  batchId?: string;
  status?: string;
  riskLevel?: string;
  q?: string;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== "") query.set(key, String(value)); });
  const suffix = query.toString() ? `?${query}` : "";
  return request<AdminTraceUnit[]>(`/admin/trace/units${suffix}`);
}
export function transitionAdminTraceUnit(unitId: string, payload: { action: TraceTransitionAction; expectedVersion: number }) {
  return request<AdminTraceUnit>(`/admin/trace/units/${encodeURIComponent(unitId)}/transition`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export function bulkTransitionAdminTraceUnits(payload: {
  action: TraceTransitionAction;
  publicCodes: string[];
  dryRun: boolean;
}) {
  return request<AdminTraceBulkTransitionResult>("/admin/trace/units/bulk-transition", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export function voidAdminTraceUnit(unitId: string, reason: string) {
  return request<AdminTraceUnit>(`/admin/trace/units/${encodeURIComponent(unitId)}/void`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}
export function reviewAdminTraceUnitRisk(unitId: string, payload: { decision: TraceRiskDecision; reason: string }) {
  return request<AdminTraceUnit>(`/admin/trace/units/${encodeURIComponent(unitId)}/risk-review`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export function listAdminTraceAnchors() {
  return request<AdminTraceAnchor[]>("/admin/trace/anchors");
}
export function processAdminTraceAnchors() {
  return request<{ processed: number; failed: number }>("/admin/trace/anchors/process", {
    method: "POST",
    body: "{}",
  });
}
export function listAdminTraceOutbox(status?: string) {
  return request<AdminTraceOutboxJob[]>(`/admin/trace/outbox${status ? `?status=${encodeURIComponent(status)}` : ""}`);
}
export function retryAdminTraceOutbox(jobId: string) {
  return request<{ id: string; status: string; attempts: number }>(
    `/admin/trace/outbox/${encodeURIComponent(jobId)}/retry`,
    { method: "POST", body: "{}" },
  );
}
