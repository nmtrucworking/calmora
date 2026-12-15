export type QrAccessGrant = {
  code: string;
  productSlug: string;
  batchCode: string;
  grantedAt: number;
  expiresAt: number;
  ticket: string;
};

const MAX_TICKET_AGE_MS = 4 * 60 * 60 * 1000; // 4 hours
const SECRET_SEED = "senova-qr-access-v1";

function computeChecksum(code: string, productSlug: string, timestamp: number): string {
  const message = `${code}:${productSlug}:${timestamp}:${SECRET_SEED}`;
  let hash = 0;
  for (let i = 0; i < message.length; i++) {
    const char = message.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function toBase64(str: string): string {
  if (typeof btoa === "function") {
    return btoa(str);
  }
  const maybeBuffer = (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer;
  if (maybeBuffer) {
    return maybeBuffer.from(str, "utf-8").toString("base64");
  }
  return "";
}

function fromBase64(b64: string): string {
  if (typeof atob === "function") {
    return atob(b64);
  }
  const maybeBuffer = (globalThis as unknown as { Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } } }).Buffer;
  if (maybeBuffer) {
    return maybeBuffer.from(b64, "base64").toString("utf-8");
  }
  return "";
}

export function createQrAccessTicket(
  code: string,
  productSlug: string,
  batchCode?: string,
  now = Date.now(),
): string {
  const timestamp = now;
  const checksum = computeChecksum(code.trim().toUpperCase(), productSlug, timestamp);
  const payload = {
    c: code.trim().toUpperCase(),
    p: productSlug,
    b: (batchCode || code).trim().toUpperCase(),
    t: timestamp,
    s: checksum,
  };
  const jsonStr = JSON.stringify(payload);
  return toBase64(jsonStr).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function verifyQrAccessTicket(
  ticket: string,
  expectedProductSlug?: string,
  now = Date.now(),
): { valid: boolean; grant?: QrAccessGrant } {
  if (!ticket || typeof ticket !== "string") {
    return { valid: false };
  }

  try {
    const padded = ticket.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (ticket.length % 4)) % 4);
    const jsonStr = fromBase64(padded);

    const payload = JSON.parse(jsonStr);
    if (!payload.c || !payload.p || !payload.t || !payload.s) {
      return { valid: false };
    }

    if (expectedProductSlug && payload.p !== expectedProductSlug) {
      return { valid: false };
    }

    const expectedChecksum = computeChecksum(payload.c, payload.p, payload.t);
    if (payload.s !== expectedChecksum) {
      return { valid: false };
    }

    if (now - payload.t > MAX_TICKET_AGE_MS || payload.t > now + 60_000) {
      return { valid: false };
    }

    const grant: QrAccessGrant = {
      code: payload.c,
      productSlug: payload.p,
      batchCode: payload.b || payload.c,
      grantedAt: payload.t,
      expiresAt: payload.t + MAX_TICKET_AGE_MS,
      ticket,
    };
    return { valid: true, grant };
  } catch {
    return { valid: false };
  }
}

const memoryStorage = new Map<string, string>();

function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // sessionStorage blocked or unavailable
  }
  return memoryStorage.get(key) ?? null;
}

function safeSetItem(key: string, value: string): void {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // sessionStorage blocked or unavailable
  }
  memoryStorage.set(key, value);
}

function safeRemoveItem(key: string): void {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // sessionStorage blocked or unavailable
  }
  memoryStorage.delete(key);
}

export function saveQrAccessGrant(grant: QrAccessGrant): void {
  const key = `senova_qr_access_${grant.productSlug}`;
  safeSetItem(key, JSON.stringify(grant));
  safeSetItem("senova_qr_active_product", grant.productSlug);
}

export function getStoredQrAccessGrant(productSlug?: string, now = Date.now()): QrAccessGrant | null {
  let targetSlug = productSlug;
  if (!targetSlug) {
    const active = safeGetItem("senova_qr_active_product");
    if (!active) return null;
    targetSlug = active;
  }

  const key = `senova_qr_access_${targetSlug}`;
  const raw = safeGetItem(key);
  if (!raw) return null;

  try {
    const grant = JSON.parse(raw) as QrAccessGrant;
    if (now > grant.expiresAt) {
      safeRemoveItem(key);
      return null;
    }
    return grant;
  } catch {
    safeRemoveItem(key);
    return null;
  }
}

export function clearQrAccess(productSlug?: string): void {
  if (productSlug) {
    safeRemoveItem(`senova_qr_access_${productSlug}`);
  } else {
    const active = safeGetItem("senova_qr_active_product");
    if (active) {
      safeRemoveItem(`senova_qr_access_${active}`);
      safeRemoveItem("senova_qr_active_product");
    }
  }
}

export function hasValidQrAccess(
  productSlug: string | undefined,
  searchString: string,
  now = Date.now(),
): { hasAccess: boolean; grant: QrAccessGrant | null } {
  if (!productSlug) {
    return { hasAccess: false, grant: null };
  }

  // 1. Check ticket in search query string
  if (searchString) {
    const params = new URLSearchParams(searchString);
    const ticket = params.get("ticket");
    if (ticket) {
      const verification = verifyQrAccessTicket(ticket, productSlug, now);
      if (verification.valid && verification.grant) {
        saveQrAccessGrant(verification.grant);
        return { hasAccess: true, grant: verification.grant };
      }
    }
  }

  // 2. Check session storage grant
  const stored = getStoredQrAccessGrant(productSlug, now);
  if (stored) {
    return { hasAccess: true, grant: stored };
  }

  return { hasAccess: false, grant: null };
}
