import { afterEach, describe, expect, it, vi } from "vitest";
import { activateUnit, getBatchTrace, getUnitTrace, TraceApiError } from "./trace";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
    removeItem: (key: string) => { store.delete(key); },
    clear: () => { store.clear(); },
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("public trace API client", () => {
  it("fetches unit and batch traceability payloads", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.test");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            publicCode: "UNITABC12345",
            product: { slug: "petal-pack", name: "Senova Petal Pack", role: "Mở" },
            batch: { batchCode: "PP-202612-01" },
            verification: { status: "valid-unactivated", messageCode: "UNIT_VALID_NOT_ACTIVATED" },
            trace: { sourceSummary: { lotusRegion: "Đồng Tháp" }, timeline: [] },
            proof: { status: "confirmed", network: "database-local", match: true },
            content: { experiencePath: "/experience/petal-pack", contentVersion: "v2" },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            batchCode: "PP-202612-01",
            productSlug: "petal-pack",
            status: "approved",
            sourceSummary: { lotusRegion: "Đồng Tháp" },
            timeline: [],
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const unit = await getUnitTrace("UNITABC12345");
    const batch = await getBatchTrace("PP-202612-01");

    expect(unit.publicCode).toBe("UNITABC12345");
    expect(batch.batchCode).toBe("PP-202612-01");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.test/api/v1/trace/units/UNITABC12345");
    expect(fetchMock.mock.calls[1][0]).toBe("https://api.test/api/v1/trace/batches/PP-202612-01");
  });

  it("sends Idempotency-Key and persistent client token on activation and maps 429 rate limits", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.test");
    const localStorage = createMemoryStorage();
    const sessionStorage = createMemoryStorage();
    vi.stubGlobal("window", { localStorage, sessionStorage });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            result: "activated",
            verificationStatus: "activated",
            activatedAt: "2026-12-14T10:00:00Z",
            messageCode: "ACTIVATION_SUCCESS",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({
          success: false,
          error: { code: "ACTIVATION_RATE_LIMITED", message: "Too many requests" },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const activated = await activateUnit("UNITABC12345", "ABCD-EFGH-JKLM", "activate-fixed-key");
    expect(activated.result).toBe("activated");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: expect.objectContaining({ "Idempotency-Key": "activate-fixed-key" }),
    });
    expect(localStorage.getItem("senova_trace_client_token")).toBeTruthy();

    await expect(activateUnit("UNITABC12345", "WRONG-CODE-1234")).rejects.toEqual(
      new TraceApiError("ACTIVATION_RATE_LIMITED", "Too many requests", 429),
    );
  });
});
