import { ArrowLeft, ArrowRight, Check, QrCode } from "lucide-react";
import { useState } from "react";
import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { ImageReveal } from "@shared/components/luxury/ImageReveal";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { SectionEyebrow } from "@shared/components/luxury/SectionEyebrow";
import { useLanguage, type Language } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { Link } from "@app/router/RouterContext";
import type { ProductId, SenovaProduct } from "@features/products/data/products";
import { getImageAssetByPath } from "@features/content/imageManifest";
import { ImageStatusLabel } from "@shared/components/media/ImageStatusLabel";
import { ResponsiveImage } from "@shared/components/media/ResponsiveImage";
import { productTrustItems, servicePromise, trustStatusLabel } from "@features/content/trustContent";
import { useInquiryBag } from "@app/providers/InquiryBagContext";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import {
  resolvePublicProduct,
  sortCatalogProducts,
} from "@features/products/utils/resolvePublicProduct";

type ProductDetailPageProps = {
  product?: SenovaProduct;
};

const detailCopy: Record<
  Language,
  {
    products: string;
    notFoundTitle: string;
    notFoundText: string;
    notFoundCta: string;
    configuration: string;
    addToBag: string;
    included: string;
    materials: string;
    ritual: string;
    culturalStory: string;
    related: string;
    preorderTitle: string;
    preorderText: string;
    preorder: string;
    qrTitle: string;
    qrText: string;
  }
> = {
  vi: {
    products: "Bộ sưu tập",
    notFoundTitle: "Trang sản phẩm đang được chuẩn bị.",
    notFoundText: "Mã đường dẫn này chưa có nội dung công khai. Bạn có thể quay về bộ sưu tập Senova.",
    notFoundCta: "Về trang sản phẩm",
    configuration: "Cấu hình",
    addToBag: "Thêm vào danh sách chọn",
    included: "Trong cấu hình này",
    materials: "Chất liệu và chi tiết",
    ritual: "Liên Trà Hoà Thức · Nghi thức sử dụng",
    culturalStory: "Không gian số đồng hành",
    related: "Sản phẩm liên quan",
    preorderTitle: "Đội ngũ Senova xác nhận trước khi chốt đơn.",
    preorderText:
      "Senova đang tiếp nhận yêu cầu đặt trước. Gửi thông tin để được tư vấn cấu hình, lịch giao và ghi chú quà tặng.",
    preorder: "Thêm vào danh sách chọn",
    qrTitle: "Quét mã QR ngay khi mở hộp để khởi mở Liên Trà Hoà Thức.",
    qrText:
      "Từ giây phút mở hộp, mã QR dẫn dắt từng thức pha trà, đếm ngược 3 phút tĩnh đợi cùng audio chuyện Việt, mở hồ sơ truy xuất lô và ghi nhận phản hồi cuối hành trình.",
  },
  en: {
    products: "Collection",
    notFoundTitle: "This product page is being prepared.",
    notFoundText: "This route does not have public content yet. You can return to the Senova collection.",
    notFoundCta: "Back to products",
    configuration: "Configuration",
    addToBag: "Add to selection",
    included: "Included",
    materials: "Materials and details",
    ritual: "Liên Trà Hoà Thức · Usage ritual",
    culturalStory: "Guided digital companion",
    related: "Related products",
    preorderTitle: "Concierge confirms before finalizing.",
    preorderText:
      "Senova currently works through inquiry and preorder. Send a request for configuration, delivery timing and gift notes.",
    preorder: "Add to selection",
    qrTitle: "Scan the QR code upon unboxing to enter Liên Trà Hoà Thức.",
    qrText:
      "From the moment you open the box, the QR companion guides every movement, times the 3-minute narrated steep, verifies batch provenance and collects reflections.",
  },
};

function ProductNotFound() {
  const { language } = useLanguage();
  const copy = detailCopy[language];

  return (
    <EditorialSection>
      <div className="mx-auto max-w-[44rem] text-center">
        <SectionEyebrow>{copy.products}</SectionEyebrow>
        <h1 className="mt-4 mb-0 font-display text-[clamp(1.9rem,4vw,3.2rem)] font-[430] leading-[1.08] text-text">
          {copy.notFoundTitle}
        </h1>
        <p className="mt-5 mb-0 leading-[1.75] text-text-muted">{copy.notFoundText}</p>
        <div className="mt-8">
          <LuxuryButton href="/products">{copy.notFoundCta}</LuxuryButton>
        </div>
      </div>
    </EditorialSection>
  );
}

export default function ProductDetailPage({ product: baseProduct }: ProductDetailPageProps) {
  const { language } = useLanguage();
  const { products: catalogProducts, catalogSource } = useProductCatalog();
  const { addItemValidated, pendingAdd } = useInquiryBag();
  const copy = detailCopy[language];
  const isPublished =
    baseProduct !== undefined &&
    baseProduct.status !== "draft" &&
    baseProduct.status !== "archived";
  const product =
    baseProduct && isPublished
      ? resolvePublicProduct(baseProduct, language, catalogSource)
      : undefined;
  const [selectedVariant, setSelectedVariant] = useState(product?.variants[0]?.id);

  if (!baseProduct || !product) {
    return <ProductNotFound />;
  }

  const selectedVariantData = product.variants.find((variant) => variant.id === selectedVariant) ?? product.variants[0];
  const enabledDeliveryScopes = selectedVariantData?.deliveryScopes?.filter((scope) => scope.enabled) ?? [];
  const unavailableStatuses = ["TEMPORARILY_UNAVAILABLE", "SOLD_OUT", "DISCONTINUED"];
  const canPreorder =
    Boolean(selectedVariantData) &&
    selectedVariantData?.available !== false &&
    !unavailableStatuses.includes(baseProduct.commerce?.status ?? "PRE_ORDER");
  const relatedProducts = sortCatalogProducts(catalogProducts)
    .filter((item) => item.slug !== baseProduct.slug)
    .map((item) => resolvePublicProduct(item, language, catalogSource));
  const heroAsset = getImageAssetByPath(product.image);
  const trustItems = productTrustItems.filter((item) => item.productId === baseProduct.slug);
  const hasQrExperience =
    baseProduct.slug === "classic" ||
    baseProduct.slug === "petal-pack" ||
    baseProduct.slug === "gift-set";
  const addSelected = () => {
    if (selectedVariantData) {
      void addItemValidated({
        productId: baseProduct.slug as ProductId,
        variantId: selectedVariantData.id,
      });
    }
  };

  return (
    <article className="bg-[var(--page-bg)]">
      <section className="relative overflow-hidden bg-[var(--senova-forest-black)] px-6 pt-20 pb-12 text-text-inverse max-[760px]:px-4">
        <div className="mx-auto max-w-[var(--page-max)]">
          <Link
            href="/products"
            className="inline-flex h-8 items-center gap-1.5 text-[0.78rem] font-[600] text-text-inverse-muted no-underline hover:text-text-inverse"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            {copy.products}
          </Link>

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)] items-center gap-[clamp(1.5rem,3.5vw,3rem)] max-[900px]:grid-cols-1">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <SectionEyebrow className="text-accent-gold">{product.eyebrow}</SectionEyebrow>
                <ContentSourceBadge
                  mode={catalogSource === "api" ? "admin-live" : "mock-fallback"}
                  inverse
                />
              </div>
              <h1 className="mt-3 mb-0 max-w-[14ch] font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-[380] leading-[1.08]">
                {product.name}
              </h1>
              <p className="mt-3 mb-0 font-display text-[clamp(0.95rem,1.6vw,1.25rem)] font-[400] leading-[1.25] text-accent-gold">
                {product.tagline}
              </p>
              <p className="mt-3 mb-0 max-w-[36rem] text-[0.84rem] leading-[1.65] text-text-inverse-muted">
                {product.description}
              </p>

              <div className="mt-5 grid max-w-[28rem] gap-2.5 border border-[rgba(243,239,229,0.14)] bg-[rgba(243,239,229,0.045)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-[1.18rem] text-accent-gold">{product.priceLabel}</span>
                  <span className="text-[0.72rem] uppercase tracking-[0.16em] text-text-inverse-soft">
                    {product.availability}
                  </span>
                </div>
                <div className="grid gap-2">
                  <SectionEyebrow className="text-accent-gold text-[0.66rem]">{copy.configuration}</SectionEyebrow>
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className={`min-h-9 border px-3 py-2 text-left transition-colors cursor-pointer ${
                        selectedVariant === variant.id
                          ? "border-accent-gold bg-[rgba(175,149,88,0.16)]"
                          : "border-[rgba(243,239,229,0.16)] bg-transparent"
                      }`}
                      onClick={() => setSelectedVariant(variant.id)}
                    >
                      <span className="block font-[600] text-[0.82rem] text-text-inverse">{variant.label}</span>
                      <span className="text-[0.76rem] text-text-inverse-muted">{variant.note}</span>
                    </button>
                  ))}
                </div>
                <div className="grid gap-1.5 border-t border-[rgba(243,239,229,0.14)] pt-3 text-[0.78rem] text-text-inverse-muted">
                  <p className="m-0">
                    {language === "vi" ? "Thời gian chuẩn bị" : "Preparation time"}: {selectedVariantData?.preparationTime
                      ? `${selectedVariantData.preparationTime.min}–${selectedVariantData.preparationTime.max} ${language === "vi" ? "ngày làm việc" : "business days"}`
                      : language === "vi" ? "Senova sẽ xác nhận sau khi nhận yêu cầu" : "Senova will confirm after receiving the request"}
                  </p>
                  <p className="m-0">
                    {language === "vi" ? "Phạm vi giao hàng" : "Delivery scope"}: {enabledDeliveryScopes.length
                      ? enabledDeliveryScopes.map((scope) => language === "vi" ? scope.label : scope.code === "VN" ? "Nationwide" : scope.code === "HCM" ? "Ho Chi Minh City" : scope.label).join(", ")
                      : language === "vi" ? "Xác nhận theo sản phẩm" : "Confirmed by product"}
                  </p>
                  {selectedVariantData?.preparationTime?.isAssumption ? (
                    <p className="m-0 text-[0.72rem] text-accent-gold">{language === "vi" ? "Thông tin dự kiến, đang được kiểm chứng." : "Estimated information, still being validated."}</p>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                {canPreorder ? (
                  <LuxuryButton
                    onClick={addSelected}
                    loading={pendingAdd}
                    variant="dark"
                  >
                    {copy.addToBag}
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </LuxuryButton>
                ) : (
                  <span className="inline-flex min-h-9 items-center border border-[rgba(243,239,229,0.3)] px-4 text-xs text-text-inverse-muted">
                    {language === "vi" ? "Tạm ngừng nhận đặt trước" : "Preorders temporarily paused"}
                  </span>
                )}
                {hasQrExperience ? (
                  <LuxuryButton href={`/experience/${baseProduct.slug}`} variant="light">
                    {language === "vi" ? "Mở Liên Trà Hoà Thức" : "Open Liên Trà Hoà Thức"}
                  </LuxuryButton>
                ) : null}
              </div>
            </div>

            <div className="relative">
              <ImageReveal
                src={publicImageUrl(product.image)}
                alt={product.heroAlt}
                className="aspect-[4/5] max-h-[min(28rem,62svh)] w-full border-[rgba(243,239,229,0.16)] bg-[rgba(243,239,229,0.04)]"
                imageClassName="object-cover"
                loading="eager"
              />
              {heroAsset ? <ImageStatusLabel asset={heroAsset} language={language} /> : null}
            </div>
          </div>
        </div>
      </section>

      <EditorialSection>
        <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-[clamp(2rem,6vw,5rem)] max-[900px]:grid-cols-1">
          <div>
            <div className="mb-2">
              <ContentSourceBadge
                mode={
                  catalogSource === "mock-fallback"
                    ? "mock-fallback"
                    : product.hasEditorialTemplate
                      ? "hybrid-product"
                      : "admin-live"
                }
              />
            </div>
            <ProductStatement eyebrow={product.role} title={product.tagline} text={product.shortDescription} />
          </div>
          <div className="grid gap-5">
            {product.highlights.map((highlight) => (
              <div key={highlight} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 border-t border-border py-4">
                <Check aria-hidden="true" className="mt-1 h-4 w-4 text-accent-strong" />
                <p className="m-0 leading-[1.7] text-text-muted">{highlight}</p>
              </div>
            ))}
          </div>
        </div>
      </EditorialSection>

      <EditorialSection className="bg-[var(--surface)]">
        <div className="mb-4 flex justify-end">
          <ContentSourceBadge mode="editorial-static" />
        </div>
        <div className="grid grid-cols-2 gap-6 max-[900px]:grid-cols-1">
          <section className="border border-border bg-[var(--surface-paper)] p-6">
            <SectionEyebrow>{copy.included}</SectionEyebrow>
            <ul className="mt-6 mb-0 grid list-none gap-4 p-0">
              {product.includedItems.map((item) => (
                <li key={item} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 text-text-muted">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 text-[var(--accent)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border border-border bg-[var(--surface-paper)] p-6">
            <SectionEyebrow>{copy.materials}</SectionEyebrow>
            <div className="mt-6 grid gap-5">
              {product.materialNotes.map((note) => (
                <article key={note.title} className="border-t border-border pt-4">
                  <h2 className="m-0 font-display text-[1.55rem] font-[430] text-[var(--accent)]">
                    {note.title}
                  </h2>
                  <p className="mt-2 mb-0 leading-[1.7] text-text-muted">{note.text}</p>
                </article>
              ))}
              <p className="m-0 border-t border-border pt-4 leading-[1.7] text-text-muted">{product.dimensions}</p>
            </div>
          </section>
        </div>
      </EditorialSection>

      <EditorialSection>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ProductStatement
            eyebrow={language === "vi" ? "Bằng chứng & trạng thái" : "Evidence & status"}
            title={language === "vi" ? "Thông tin được công bố theo mức độ xác nhận." : "Information is published with an explicit confidence level."}
            text={language === "vi" ? "Các chi tiết đang kiểm chứng hoặc hoàn thiện không được trình bày như cam kết thương mại cuối cùng." : "Items under validation or development are not presented as final commercial claims."}
          />
          <ContentSourceBadge mode="editorial-static" />
        </div>
        <div className="mt-9 grid grid-cols-2 gap-px border border-border bg-border max-[720px]:grid-cols-1">
          {trustItems.map((item) => (
            <article key={item.id} className="bg-[var(--surface-paper)] p-6">
              <span className="text-[0.72rem] font-[700] uppercase tracking-[0.12em] text-accent-strong">{trustStatusLabel[language][item.status]}</span>
              <h2 className="mt-4 mb-0 text-[0.88rem] font-[650] text-text-muted">{item.label[language]}</h2>
              <p className="mt-2 mb-0 font-display text-[1.5rem] leading-[1.3]">{item.value[language]}</p>
            </article>
          ))}
          <article className="bg-[var(--surface-paper)] p-6">
            <span className="text-[0.72rem] font-[700] uppercase tracking-[0.12em] text-accent-strong">{language === "vi" ? "Dịch vụ" : "Service"}</span>
            <h2 className="mt-4 mb-0 text-[0.88rem] font-[650] text-text-muted">{language === "vi" ? "Cam kết phản hồi" : "Response promise"}</h2>
            <p className="mt-2 mb-0 font-display text-[1.5rem] leading-[1.3]">{servicePromise.responseTime[language]}</p>
          </article>
          <article className="bg-[var(--surface-paper)] p-6">
            <span className="text-[0.72rem] font-[700] uppercase tracking-[0.12em] text-accent-strong">{language === "vi" ? "Xác nhận đơn" : "Order confirmation"}</span>
            <h2 className="mt-4 mb-0 text-[0.88rem] font-[650] text-text-muted">{servicePromise.preparationTime[language]}</h2>
            <p className="mt-2 mb-0 leading-[1.7] text-text">{servicePromise.paymentMethod[language]}</p>
          </article>
        </div>
      </EditorialSection>

      <EditorialSection>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ProductStatement eyebrow={copy.ritual} title={product.tagline} text={product.culturalNote} />
          <ContentSourceBadge mode="editorial-static" />
        </div>
        <div
          className={`mt-7 grid gap-5 max-[1000px]:grid-cols-2 max-[620px]:grid-cols-1 ${
            product.experienceSteps.length === 3 || product.experienceSteps.length === 6
              ? "grid-cols-3"
              : "grid-cols-4"
          }`}
        >
          {product.experienceSteps.map((step, index) => (
            <article key={step.title} className="grid min-h-[11rem] content-between border-t border-border-strong py-4">
              <span className="font-display text-[1.4rem] text-accent-strong">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h2 className="m-0 text-[1rem] font-[650] text-[var(--accent)]">{step.title}</h2>
                <p className="mt-2 mb-0 text-[0.86rem] leading-[1.62] text-text-muted">{step.text}</p>
              </div>
            </article>
          ))}
        </div>
      </EditorialSection>

      {hasQrExperience ? (
        <EditorialSection className="bg-[var(--surface)]">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 border border-border bg-[var(--surface-paper)] p-6 max-[900px]:grid-cols-1">
            <QrCode aria-hidden="true" className="h-10 w-10 text-accent-strong" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <SectionEyebrow>{copy.culturalStory}</SectionEyebrow>
                <ContentSourceBadge mode="editorial-static" />
              </div>
              <h2 className="mt-3 mb-0 font-display text-[clamp(1.6rem,3.2vw,2.4rem)] font-[430] text-text">
                {copy.qrTitle}
              </h2>
              <p className="mt-3 mb-0 leading-[1.75] text-text-muted">{copy.qrText}</p>
              <p className="mt-2 text-xs font-semibold tracking-wider uppercase text-accent-strong">
                {language === "vi" ? "✦ Kích hoạt độc quyền bằng mã QR trên bao bì vật lý" : "✦ Exclusively activated via physical packaging QR code"}
              </p>
            </div>
            <LuxuryButton href={`/experience/${baseProduct.slug}`} variant="primary">
              {product.primaryAction.label}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </LuxuryButton>
          </div>
        </EditorialSection>
      ) : null}

      {relatedProducts.length > 0 ? (
        <EditorialSection>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <ProductStatement
              eyebrow={copy.related}
              title={language === "vi" ? "Những nhịp còn lại đang công khai trong hệ Senova." : "Other published expressions in Senova."}
              text={
                language === "vi"
                  ? "Chỉ hiển thị các sản phẩm đang ở trạng thái Hoạt động trong Quản trị."
                  : "Showing only products currently marked Active in Admin."
              }
            />
            <ContentSourceBadge mode={catalogSource === "api" ? "admin-live" : "mock-fallback"} />
          </div>
          <div
            className={`mt-8 grid gap-5 max-[760px]:grid-cols-1 ${
              relatedProducts.length === 1 ? "max-w-[34rem] grid-cols-1" : "grid-cols-2"
            }`}
          >
            {relatedProducts.map((related) => {
              const relatedAsset = getImageAssetByPath(related.image);

              return (
                <Link
                  key={related.slug}
                  href={`/products/${related.slug}`}
                  className="grid overflow-hidden border border-border bg-[var(--surface-paper)] text-text no-underline shadow-[var(--shadow-luxury-sm)]"
                >
                  {relatedAsset ? (
                    <ResponsiveImage
                      asset={relatedAsset}
                      alt={related.heroAlt}
                      className="aspect-[16/10] max-h-[14rem] w-full object-cover saturate-[0.86]"
                      sizes="(max-width: 760px) 100vw, 50vw"
                    />
                  ) : (
                    <img
                      src={publicImageUrl(related.image)}
                      alt={related.heroAlt}
                      className="aspect-[16/10] max-h-[14rem] w-full object-cover saturate-[0.86]"
                      loading="lazy"
                    />
                  )}
                  <div className="p-5">
                    <SectionEyebrow>{related.role}</SectionEyebrow>
                    <h2 className="mt-2 mb-0 font-display text-[clamp(1.4rem,2.4vw,2rem)] font-[430] text-text">
                      {related.name}
                    </h2>
                    <p className="mt-2.5 mb-0 text-[0.88rem] leading-[1.65] text-text-muted">{related.shortDescription}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </EditorialSection>
      ) : null}

      <EditorialSection className="bg-[var(--senova-forest-black)] text-text-inverse">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-8 max-[760px]:grid-cols-1">
          <ProductStatement
            eyebrow={language === "vi" ? "Dịch vụ Senova" : "Concierge"}
            title={copy.preorderTitle}
            text={copy.preorderText}
            dark
          />
          <LuxuryButton onClick={addSelected} loading={pendingAdd} disabled={!canPreorder} variant="dark">
            {copy.preorder}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </LuxuryButton>
        </div>
      </EditorialSection>

      {canPreorder ? (
        <div className="fixed inset-x-0 bottom-0 z-30 hidden items-center justify-between gap-3 border-t border-border bg-[var(--surface-strong)] px-4 py-3 shadow-brand-md max-[760px]:flex">
          <span className="min-w-0 truncate text-[0.82rem] font-[650] text-text">{product.name}</span>
          <LuxuryButton
            onClick={addSelected}
            loading={pendingAdd}
            className="min-h-10 shrink-0 px-4 py-2"
          >
            {language === "vi" ? "Gửi yêu cầu" : "Send request"}
          </LuxuryButton>
        </div>
      ) : null}
    </article>
  );
}
