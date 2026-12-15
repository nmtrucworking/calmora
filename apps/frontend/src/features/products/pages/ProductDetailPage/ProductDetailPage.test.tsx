import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LanguageProvider } from "@app/providers/LanguageContext";
import { RouterContext } from "@app/router/RouterState";
import { products, type SenovaProduct } from "@features/products/data/products";
import ProductDetailPage from ".";
import { InquiryBagProvider } from "@app/providers/InquiryBagContext";

function renderProduct(product: SenovaProduct) {
  return renderToStaticMarkup(
    <LanguageProvider>
      <RouterContext.Provider value={{ pathname: `/products/${product.slug}`, search: "", navigate: () => undefined }}>
        <InquiryBagProvider><ProductDetailPage product={product} /></InquiryBagProvider>
      </RouterContext.Provider>
    </LanguageProvider>,
  );
}

describe("ProductDetailPage", () => {
  it.each(products)("renders /products/$slug using the stable slug when the catalog id differs", (product) => {
    const apiProduct = { ...product, id: `catalog-record-${product.slug}` };
    const markup = renderProduct(apiProduct);

    expect(markup).toContain(product.name);
    expect(markup).toContain("Thêm vào danh sách chọn");
    expect(markup).not.toContain(`/experience/${product.slug}`);
    expect(markup).not.toContain("data-content-source=");
    expect(markup).not.toContain("This product page is being prepared.");
  });

  it("hides product content immediately when Admin switches status to draft", () => {
    const draftProduct: SenovaProduct = { ...products[1], status: "draft" };
    const markup = renderProduct(draftProduct);

    expect(markup).toContain("Trang sản phẩm đang được chuẩn bị.");
    expect(markup).not.toContain("Thêm vào danh sách chọn");
  });

  it("renders live Admin edits for name, tagline, shortDescription and custom slugs", () => {
    const adminEdited: SenovaProduct = {
      ...products[1],
      name: "Senova Búp Sen Đặc Tuyển",
      tagline: "Tagline chỉnh trực tiếp từ Admin",
      shortDescription: "Mô tả ngắn cập nhật trực tiếp từ Admin",
      priceLabel: "520.000 VNĐ / hộp",
    };
    const markup = renderProduct(adminEdited);

    expect(markup).toContain("Senova Búp Sen Đặc Tuyển");
    expect(markup).toContain("Tagline chỉnh trực tiếp từ Admin");
    expect(markup).toContain("Mô tả ngắn cập nhật trực tiếp từ Admin");
    expect(markup).toContain("520.000 VNĐ / hộp");
  });
});
