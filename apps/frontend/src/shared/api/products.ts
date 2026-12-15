import type { SenovaProduct } from "@features/products/data/products";
import { getApiBaseUrl } from "@shared/api/config";
import type { ApiResponse } from "@shared/api/submissions";

export class CatalogApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "CatalogApiError";
  }
}

export type RefundRule = {
  refundPercent: number;
  allowCancellation: boolean;
  allowReplacement?: boolean;
  description: string;
};

export type CancellationPolicy = {
  id: string;
  version: string;
  currency: "VND";
  status: "draft" | "active" | "archived";
  reviewStatus?: string;
  stages: {
    beforePayment: RefundRule;
    paidBeforePreparation: RefundRule;
    preparingStandardProduct: RefundRule;
    customizedProduct: RefundRule;
    handedToCarrier: RefundRule;
    sellerUnableToFulfill: RefundRule;
    defectiveOrIncorrectProduct: RefundRule;
  };
};

const CATALOG_SYNC_EVENT = "senova:catalog-updated";
const CATALOG_CHANNEL_NAME = "senova-catalog";

export function notifyCatalogUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CATALOG_SYNC_EVENT));
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(CATALOG_CHANNEL_NAME);
      channel.postMessage({ type: CATALOG_SYNC_EVENT, at: Date.now() });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts.
    }
  }
}

export function subscribeCatalogUpdates(onUpdate: () => void): () => void {
  const handleEvent = () => onUpdate();
  if (typeof window !== "undefined") {
    window.addEventListener(CATALOG_SYNC_EVENT, handleEvent);
  }
  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(CATALOG_CHANNEL_NAME);
      channel.onmessage = handleEvent;
    } catch {
      channel = null;
    }
  }
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener(CATALOG_SYNC_EVENT, handleEvent);
    }
    channel?.close();
  };
}

export async function fetchProducts(signal?: AbortSignal): Promise<SenovaProduct[]> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/products`, {
    signal,
    cache: "no-store",
  });
  const result = (await response.json()) as ApiResponse<SenovaProduct[]>;
  if (!response.ok || !result.success || !result.data) {
    throw new CatalogApiError(
      result.error?.code ?? "CATALOG_API_ERROR",
      result.error?.message ?? "Product catalog is unavailable.",
    );
  }
  return result.data.filter(
    (product) => product.status !== "draft" && product.status !== "archived",
  );
}

export async function fetchProductForSelection(slug: string): Promise<SenovaProduct> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/products/${encodeURIComponent(slug)}`, { cache: "no-store" });
  const result = (await response.json()) as ApiResponse<SenovaProduct>;
  if (!response.ok || !result.success || !result.data) {
    throw new CatalogApiError(
      result.error?.code ?? "PRODUCT_UNAVAILABLE",
      result.error?.message ?? "Product availability could not be confirmed.",
    );
  }
  return result.data;
}

export async function fetchCancellationPolicy(
  policyId: string,
  signal?: AbortSignal,
): Promise<CancellationPolicy> {
  const response = await fetch(`${getApiBaseUrl()}/api/cancellation-policies/${encodeURIComponent(policyId)}`, {
    signal,
  });
  const result = (await response.json()) as ApiResponse<CancellationPolicy>;
  if (!response.ok || !result.success || !result.data) {
    throw new CatalogApiError(
      result.error?.code ?? "POLICY_API_ERROR",
      result.error?.message ?? "Cancellation policy is unavailable.",
    );
  }
  return result.data;
}
