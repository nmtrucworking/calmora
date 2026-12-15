import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCancellationPolicy, fetchProducts } from "@shared/api/products";

afterEach(() => vi.unstubAllGlobals());

describe("product API adapter", () => {
  it("returns camelCase product data from /api/v1/products and filters out draft/archived items", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: [
          { id: "classic", slug: "classic", shortDescription: "Tea", status: "active" },
          { id: "petal-pack", slug: "petal-pack", shortDescription: "Draft bud", status: "draft" },
          { id: "gift-set", slug: "gift-set", shortDescription: "Archived gift", status: "archived" },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchProducts();
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/products");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ slug: "classic", shortDescription: "Tea" });
  });

  it("does not hide backend business errors with local data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ success: false, error: { code: "CATALOG_UNAVAILABLE", message: "Unavailable" } }),
      }),
    );
    await expect(fetchProducts()).rejects.toEqual(
      expect.objectContaining({ code: "CATALOG_UNAVAILABLE", message: "Unavailable", name: "CatalogApiError" }),
    );
  });

  it("loads the backend cancellation policy", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: "senova-preorder-v1",
            stages: { paidBeforePreparation: { refundPercent: 90 } },
          },
        }),
      }),
    );
    const policy = await fetchCancellationPolicy("senova-preorder-v1");
    expect(policy.stages.paidBeforePreparation.refundPercent).toBe(90);
  });
});
