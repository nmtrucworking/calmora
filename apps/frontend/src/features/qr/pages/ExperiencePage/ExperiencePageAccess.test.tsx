import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { LanguageProvider } from "@app/providers/LanguageContext";
import { RouterContext } from "@app/router/RouterState";
import { getProductBySlug } from "@features/products/data/products";
import {
  clearQrAccess,
  createQrAccessTicket,
  saveQrAccessGrant,
} from "@features/qr/services/qrAccessSession";
import ExperiencePage from "./index";
import FeedbackPage from "../FeedbackPage";

describe("QR Experience access restrictions", () => {
  const product = getProductBySlug("petal-pack")!;
  const giftSet = getProductBySlug("gift-set")!;

  beforeEach(() => {
    clearQrAccess("petal-pack");
    clearQrAccess("gift-set");
    clearQrAccess();
  });

  it("blocks direct URL access to ExperiencePage and renders the QR gate", () => {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/experience/petal-pack",
            search: "",
            navigate: () => undefined,
          }}
        >
          <ExperiencePage product={product} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(markup).toContain("Trải nghiệm độc quyền từ mã QR");
    expect(markup).toContain("Nhập mã, ví dụ: PP-2601-A");
    expect(markup).not.toContain("data-scene=\"0\"");
  });

  it("permits access to ExperiencePage when a valid ticket query parameter is present", () => {
    const ticket = createQrAccessTicket("PP-2601-A", "petal-pack", "PP-2601-A");

    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/experience/petal-pack",
            search: `?batch=PP-2601-A&source=qr&ticket=${ticket}`,
            navigate: () => undefined,
          }}
        >
          <ExperiencePage product={product} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).not.toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(markup).toContain("Petal Pack");
    expect(markup).toContain("Truy xuất nguồn gốc ngay");
    expect(markup).toContain("/trace/PP-2601-A");
  });

  it("keeps bare /experience/:slug gated even when an older session grant exists in storage (requires URL ticket)", () => {
    saveQrAccessGrant({
      code: "PP-2601-A",
      productSlug: "petal-pack",
      batchCode: "PP-2601-A",
      grantedAt: Date.now(),
      expiresAt: Date.now() + 4 * 3600 * 1000,
      ticket: "valid-session",
    });

    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/experience/petal-pack",
            search: "",
            navigate: () => undefined,
          }}
        >
          <ExperiencePage product={product} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(markup).not.toContain("Truy xuất nguồn gốc ngay");
  });

  it("blocks direct URL access to FeedbackPage and renders the QR gate", () => {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/feedback/petal-pack",
            search: "",
            navigate: () => undefined,
          }}
        >
          <FeedbackPage product={product} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(markup).not.toContain("Gửi phản hồi");
  });

  it("permits access to FeedbackPage when a valid session is present", () => {
    saveQrAccessGrant({
      code: "PP-2601-A",
      productSlug: "petal-pack",
      batchCode: "PP-2601-A",
      grantedAt: Date.now(),
      expiresAt: Date.now() + 4 * 3600 * 1000,
      ticket: "valid-session",
    });

    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/feedback/petal-pack",
            search: "",
            navigate: () => undefined,
          }}
        >
          <FeedbackPage product={product} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(markup).not.toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(markup).toContain("Phản hồi");
  });

  it("renders product-specific code placeholder on Gift Set QR gate and opens fullscreen 6-movement Liên Trà Hoà Thức when unlocked", () => {
    const gatedMarkup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/experience/gift-set",
            search: "",
            navigate: () => undefined,
          }}
        >
          <ExperiencePage product={giftSet} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );
    expect(gatedMarkup).toContain("Nhập mã, ví dụ: GS-2601-A");

    const ticket = createQrAccessTicket("GS-2601-A", "gift-set", "GS-2601-A");
    const unlockedMarkup = renderToStaticMarkup(
      <LanguageProvider>
        <RouterContext.Provider
          value={{
            pathname: "/experience/gift-set",
            search: `?batch=GS-2601-A&source=qr&ticket=${ticket}`,
            navigate: () => undefined,
          }}
        >
          <ExperiencePage product={giftSet} />
        </RouterContext.Provider>
      </LanguageProvider>,
    );

    expect(unlockedMarkup).not.toContain("Yêu cầu quét mã QR trên bao bì sản phẩm");
    expect(unlockedMarkup).toContain("Senova Gift Set");
    expect(unlockedMarkup).toContain("Lục thức giao hoà");
    expect(unlockedMarkup).toContain("/trace/GS-2601-A");
  });
});
