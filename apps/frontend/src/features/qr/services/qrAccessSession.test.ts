import { beforeEach, describe, expect, it } from "vitest";
import {
  clearQrAccess,
  createQrAccessTicket,
  getStoredQrAccessGrant,
  hasValidQrAccess,
  saveQrAccessGrant,
  verifyQrAccessTicket,
} from "./qrAccessSession";

describe("qrAccessSession", () => {
  beforeEach(() => {
    clearQrAccess();
    clearQrAccess("petal-pack");
    clearQrAccess("classic");
  });

  it("generates a valid ticket and verifies it with the expected product slug", () => {
    const now = 1750000000000;
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A", now);
    expect(ticket).toBeTruthy();

    const verification = verifyQrAccessTicket(ticket, "petal-pack", now + 1000);
    expect(verification.valid).toBe(true);
    expect(verification.grant?.code).toBe("PP-2601-A");
    expect(verification.grant?.productSlug).toBe("petal-pack");
    expect(verification.grant?.batchCode).toBe("PP-2601-A");
  });

  it("rejects ticket if product slug does not match", () => {
    const now = 1750000000000;
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A", now);

    const verification = verifyQrAccessTicket(ticket, "classic", now);
    expect(verification.valid).toBe(false);
  });

  it("rejects expired tickets", () => {
    const now = 1750000000000;
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A", now);

    // 5 hours later (> 4 hours)
    const verification = verifyQrAccessTicket(ticket, "petal-pack", now + 5 * 3600 * 1000);
    expect(verification.valid).toBe(false);
  });

  it("rejects tampered tickets", () => {
    const now = 1750000000000;
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A", now);
    const tampered = ticket.slice(0, -4) + "XXXX";

    const verification = verifyQrAccessTicket(tampered, "petal-pack", now);
    expect(verification.valid).toBe(false);
  });

  it("saves and retrieves grant from storage", () => {
    const now = 1750000000000;
    const grant = {
      code: "PP-2601-A",
      productSlug: "petal-pack",
      batchCode: "PP-2601-A",
      grantedAt: now,
      expiresAt: now + 4 * 3600 * 1000,
      ticket: "test-ticket",
    };

    saveQrAccessGrant(grant);
    const retrieved = getStoredQrAccessGrant("petal-pack", now + 1000);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.code).toBe("PP-2601-A");

    // After expiration
    const expiredRetrieved = getStoredQrAccessGrant("petal-pack", now + 5 * 3600 * 1000);
    expect(expiredRetrieved).toBeNull();
  });

  it("checks access through URL search param ticket and promotes to storage", () => {
    const now = 1750000000000;
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A", now);

    // Initial check without session
    const resultWithTicket = hasValidQrAccess("petal-pack", `?source=qr&ticket=${ticket}`, now);
    expect(resultWithTicket.hasAccess).toBe(true);
    expect(resultWithTicket.grant?.code).toBe("PP-2601-A");

    // Subsequent check without ticket (e.g. page refresh or internal navigation)
    const resultFromStorage = hasValidQrAccess("petal-pack", "", now + 1000);
    expect(resultFromStorage.hasAccess).toBe(true);
    expect(resultFromStorage.grant?.code).toBe("PP-2601-A");

    // Direct access to another product without QR scan should fail
    const otherProduct = hasValidQrAccess("classic", "", now);
    expect(otherProduct.hasAccess).toBe(false);
  });
});
