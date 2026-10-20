import { getApiBaseUrl, hasApiBaseUrl } from "@shared/api/config";
import type { ApiResponse } from "@shared/api/submissions";

export type RequestStatus = {
  id: string;
  kind: string;
  status: "new" | "contacted" | "qualified" | "closed";
  createdAt: string;
  updatedAt: string;
  items?: { productName: string; variantName?: string; quantity: number }[];
  quote?: {
    status: "sent" | "accepted" | "cancelled";
    version: number;
    items: { productName: string; variantName?: string; quantity: number; unitPrice: number; lineTotal: number }[];
    subtotalAmount: number;
    shippingAmount: number;
    totalAmount: number;
    currency: "VND";
    note: string;
    expiresAt: string;
    expired: boolean;
  } | null;
  order?: {
    id: string;
    status: string;
    paymentMethod: "COD" | "BANK_TRANSFER";
    paymentStatus: "unpaid" | "paid" | "refunded";
    totalAmount: number;
    currency: "VND";
    createdAt: string;
    updatedAt: string;
  } | null;
};

const receiptStorageKey = "senova.requestReceipts";

export function saveRequestReceipt(id: string, token: string) {
  try {
    const previous = JSON.parse(localStorage.getItem(receiptStorageKey) ?? "{}") as Record<string, string>;
    localStorage.setItem(receiptStorageKey, JSON.stringify({ ...previous, [id]: token }));
  } catch {
    localStorage.setItem(receiptStorageKey, JSON.stringify({ [id]: token }));
  }
}

export async function acceptRequestQuote(
  id: string,
  token: string,
  quoteVersion: number,
  paymentMethod: "COD" | "BANK_TRANSFER",
): Promise<NonNullable<RequestStatus["order"]>> {
  const response = await fetch(`${getApiBaseUrl()}/api/submissions/${encodeURIComponent(id)}/accept-quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ receiptToken: token, quoteVersion, paymentMethod }),
  });
  const result = (await response.json()) as ApiResponse<NonNullable<RequestStatus["order"]>>;
  if (!response.ok || !result.success || !result.data) throw new Error(result.error?.message ?? "Không thể xác nhận báo giá.");
  return result.data;
}

export function getRequestReceipt(id: string): string {
  try {
    const receipts = JSON.parse(localStorage.getItem(receiptStorageKey) ?? "{}") as Record<string, unknown>;
    return typeof receipts[id] === "string" ? receipts[id] : "";
  } catch {
    return "";
  }
}

export async function fetchRequestStatus(id: string, token: string, signal?: AbortSignal): Promise<RequestStatus> {
  if (!hasApiBaseUrl()) throw new Error("Dịch vụ theo dõi chưa được cấu hình.");
  const response = await fetch(
    `${getApiBaseUrl()}/api/submissions/${encodeURIComponent(id)}?receiptToken=${encodeURIComponent(token)}`,
    { signal, cache: "no-store" },
  );
  const result = (await response.json()) as ApiResponse<RequestStatus>;
  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.error?.message ?? "Không tìm thấy yêu cầu. Vui lòng kiểm tra mã và khóa theo dõi.");
  }
  return result.data;
}
