import { getApiBaseUrl } from "@shared/api/config";
import type { ApiResponse } from "@shared/api/submissions";
import type { ActivationResult, BatchTrace, UnitTrace } from "@features/trace/types";

export class TraceApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = "TraceApiError";
  }
}

export function clientToken() {
  const key = "senova_trace_client_token";
  const legacyKey = "senova_trace_client";
  try {
    const existing = window.localStorage.getItem(key) ?? window.sessionStorage.getItem(legacyKey);
    if (existing) {
      window.localStorage.setItem(key, existing);
      return existing;
    }
    const token = crypto.randomUUID();
    window.localStorage.setItem(key, token);
    return token;
  } catch {
    const fallback = window.sessionStorage.getItem(legacyKey);
    if (fallback) return fallback;
    const token = crypto.randomUUID();
    window.sessionStorage.setItem(legacyKey, token);
    return token;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new TraceApiError("NETWORK_ERROR", "Không thể kết nối máy chủ truy xuất.", 0);
  }
  let result: ApiResponse<T>;
  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new TraceApiError(
      response.status === 429 ? "ACTIVATION_RATE_LIMITED" : "TRACE_API_ERROR",
      "Không thể kiểm tra mã vào lúc này.",
      response.status,
    );
  }
  if (!response.ok || !result.success || result.data === undefined) {
    throw new TraceApiError(
      result.error?.code ?? (response.status === 429 ? "ACTIVATION_RATE_LIMITED" : "TRACE_API_ERROR"),
      result.error?.message ?? "Không thể kiểm tra mã vào lúc này.",
      response.status,
    );
  }
  return result.data;
}

export function getUnitTrace(publicCode: string) {
  return request<UnitTrace>(`/trace/units/${encodeURIComponent(publicCode)}`);
}

export function getBatchTrace(batchCode: string) {
  return request<BatchTrace>(`/trace/batches/${encodeURIComponent(batchCode)}`);
}

export function recordUnitScan(publicCode: string) {
  return request<{ accepted: boolean; riskLevel: string }>(
    `/trace/units/${encodeURIComponent(publicCode)}/scan`,
    {
      method: "POST",
      body: JSON.stringify({
        source: "qr",
        path: `/trace/${publicCode}`,
        clientToken: clientToken(),
        referrer: typeof document !== "undefined" ? document.referrer || undefined : undefined,
      }),
    },
  );
}

export function activateUnit(publicCode: string, secretCode: string, idempotencyKey?: string) {
  return request<ActivationResult>(`/trace/units/${encodeURIComponent(publicCode)}/activate`, {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey ?? `activate-${crypto.randomUUID()}` },
    body: JSON.stringify({
      secretCode,
      clientToken: clientToken(),
      consent: { coarseRegion: false },
    }),
  });
}
