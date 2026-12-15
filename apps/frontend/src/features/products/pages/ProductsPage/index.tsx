import { publicImageUrl } from "@shared/utils/publicImageUrl";
import { ArrowRight, Flower2, Sparkles, Compass, ShieldCheck } from "lucide-react";
import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { ImageReveal } from "@shared/components/luxury/ImageReveal";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { SectionEyebrow } from "@shared/components/luxury/SectionEyebrow";
import { craftsmanshipPillars } from "@features/content/luxuryCopy";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { Link } from "@app/router/RouterContext";
import { getImageAssetByPath } from "@features/content/imageManifest";
import { ResponsiveImage } from "@shared/components/media/ResponsiveImage";
import { ImageStatusLabel } from "@shared/components/media/ImageStatusLabel";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import {
  resolvePublicProduct,
  sortCatalogProducts,
} from "@features/products/utils/resolvePublicProduct";

const pillarIcons = {
  flower: Flower2,
  sparkles: Sparkles,
  compass: Compass,
  shield: ShieldCheck,
} as const;

export default function ProductsPage() {
  const { language } = useLanguage();
  const { products, catalogSource, isLoading } = useProductCatalog();
  const activeProducts = sortCatalogProducts(products).map((item) =>
    resolvePublicProduct(item, language, catalogSource),
  );
  const featuredProduct =
    activeProducts.find((item) => item.slug === "petal-pack") ?? activeProducts[0];
  const featuredAsset = featuredProduct ? getImageAssetByPath(featuredProduct.image) : undefined;
  const catalogBadgeMode = catalogSource === "api" ? "admin-live" : "mock-fallback";

  const copy = {
    vi: {
      eyebrow: "Bộ sưu tập",
      title: featuredProduct
        ? featuredProduct.slug === "petal-pack"
          ? "Petal Pack giữ vai trò biểu tượng của Senova."
          : `${featuredProduct.name} dẫn dắt danh mục Senova hiện tại.`
        : "Danh mục sản phẩm đang ở chế độ bản nháp.",
      text: featuredProduct
        ? "Danh mục dưới đây hiển thị trực tiếp các sản phẩm đang ở trạng thái Hoạt động trong Quản trị. Khi một sản phẩm được chuyển về Bản nháp hoặc Lưu trữ, sản phẩm và các khối nội dung đi kèm sẽ tự động ẩn đi."
        : "Hiện chưa có sản phẩm nào ở trạng thái Hoạt động công khai. Bạn có thể kích hoạt lại sản phẩm từ trang Quản trị (/admin/products) hoặc liên hệ đội ngũ Senova để nhận tư vấn.",
      signature: featuredProduct?.slug === "petal-pack" ? "Sản phẩm chủ đạo" : "Sản phẩm tiêu điểm",
      explore: "Khám phá",
      preorder: "Đặt trước",
      compare: "Vai trò trong hệ sản phẩm",
      closingTitle: featuredProduct
        ? `Chọn một nhịp trà, hoặc bắt đầu cùng ${featuredProduct.name}.`
        : "Gửi yêu cầu để đội ngũ Senova tư vấn riêng.",
      closingText:
        "Nếu chưa chắc cấu hình phù hợp, hãy gửi yêu cầu đặt trước để Senova tư vấn theo nhu cầu cá nhân, buổi thử trà hoặc quà tặng.",
      contact: "Liên hệ tư vấn",
    },
    en: {
      eyebrow: "Collection",
      title: featuredProduct
        ? featuredProduct.slug === "petal-pack"
          ? "Petal Pack is Senova's signature."
          : `${featuredProduct.name} anchors the active Senova collection.`
        : "All products are currently in draft mode.",
      text: featuredProduct
        ? "This catalogue renders active products synced from Admin. Moving any product to Draft or Archived immediately hides it and its associated content blocks from public pages."
        : "No products are currently marked Active for public display. Publish a product in Admin (/admin/products) or contact Senova for private consultation.",
      signature: featuredProduct?.slug === "petal-pack" ? "Signature product" : "Featured product",
      explore: "Explore",
      preorder: "Pre-order",
      compare: "Role in the system",
      closingTitle: featuredProduct
        ? `Choose a tea rhythm, or begin with ${featuredProduct.name}.`
        : "Send an inquiry for private consultation.",
      closingText:
        "If the right configuration is not clear yet, send a preorder request and Senova can advise for personal use, tasting or gifting.",
      contact: "Contact concierge",
    },
  }[language];

  const gridClass =
    activeProducts.length === 1
      ? "grid grid-cols-1 max-w-[36rem] gap-5"
      : activeProducts.length === 2
        ? "grid grid-cols-2 gap-5 max-[820px]:grid-cols-1"
        : "grid grid-cols-[1.2fr_0.9fr_0.9fr] gap-5 max-[960px]:grid-cols-1";

  return (
    <div className="bg-[var(--page-bg)]">
      <section className="relative min-h-[min(33rem,82svh)] overflow-hidden bg-[var(--senova-forest-black)] px-6 pt-24 pb-10 text-text-inverse max-[760px]:px-4">
        {featuredProduct ? (
          featuredAsset ? (
            <ResponsiveImage
              asset={featuredAsset}
              alt={featuredProduct.heroAlt}
              className="absolute inset-y-0 right-0 h-full w-[58%] object-cover opacity-68 saturate-[0.72] max-[900px]:w-full max-[900px]:opacity-36"
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 900px) 100vw, 58vw"
            />
          ) : (
            <img
              src={publicImageUrl(featuredProduct.image)}
              alt={featuredProduct.heroAlt}
              className="absolute inset-y-0 right-0 h-full w-[58%] object-cover opacity-68 saturate-[0.72] max-[900px]:w-full max-[900px]:opacity-36"
              loading="eager"
            />
          )
        ) : null}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,26,22,0.94)_0%,rgba(16,26,22,0.7)_48%,rgba(16,26,22,0.18)_100%)]" />
        <div className="relative z-10 mx-auto grid min-h-[20rem] max-w-[var(--page-max)] items-end">
          <div className="max-w-[42rem]">
            <div className="flex flex-wrap items-center gap-2.5">
              <SectionEyebrow className="text-accent-gold">{copy.eyebrow}</SectionEyebrow>
              {!isLoading ? <ContentSourceBadge mode={catalogBadgeMode} inverse /> : null}
            </div>
            <h1 className="mt-3 mb-0 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-[380] leading-[1.08]">
              {copy.title}
            </h1>
            <p className="mt-4 mb-0 max-w-[36rem] text-[0.88rem] leading-[1.7] text-text-inverse-muted">
              {copy.text}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {featuredProduct ? (
                <>
                  <LuxuryButton href={`/products/${featuredProduct.slug}`} variant="dark">
                    {copy.explore} {featuredProduct.name}
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </LuxuryButton>
                  <LuxuryButton href={`/order-request?product=${encodeURIComponent(featuredProduct.slug)}`} variant="light">
                    {copy.preorder}
                  </LuxuryButton>
                </>
              ) : (
                <LuxuryButton href="/contact" variant="dark">
                  {copy.contact}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </LuxuryButton>
              )}
            </div>
          </div>
        </div>
      </section>

      {featuredProduct ? (
        <EditorialSection>
          <div className="grid grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] items-center gap-[clamp(1.75rem,4.5vw,4rem)] max-[900px]:grid-cols-1">
            <ImageReveal
              src={publicImageUrl(featuredProduct.image)}
              alt={featuredProduct.heroAlt}
              className="aspect-[4/5] max-h-[min(30rem,62svh)] w-full"
              loading="eager"
            />
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <ContentSourceBadge
                  mode={
                    catalogSource === "mock-fallback"
                      ? "mock-fallback"
                      : featuredProduct.hasEditorialTemplate
                        ? "hybrid-product"
                        : "admin-live"
                  }
                />
              </div>
              <ProductStatement eyebrow={copy.signature} title={featuredProduct.name} text={featuredProduct.description} />
              <div className="mt-6 grid gap-2.5">
                {featuredProduct.highlights.map((highlight) => (
                  <p key={highlight} className="m-0 border-t border-border py-2.5 text-[0.9rem] leading-[1.6] text-text-muted">
                    {highlight}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </EditorialSection>
      ) : null}

      {activeProducts.length > 0 ? (
        <EditorialSection className="bg-[var(--surface)]">
          <div className="grid gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <ProductStatement
                eyebrow={copy.compare}
                title={
                  language === "vi"
                    ? `${activeProducts.length} dòng sản phẩm đang công khai.`
                    : `${activeProducts.length} active product ${activeProducts.length === 1 ? "line" : "lines"} published.`
                }
                text={
                  language === "vi"
                    ? "Tên, vai trò, giá hiển thị, ảnh và trạng thái xuất bản được đồng bộ từ Quản trị; sản phẩm ở trạng thái Bản nháp được ẩn tự động."
                    : "Name, role, price label, imagery and publish status sync from Admin; Draft items are automatically hidden."
                }
              />
              <ContentSourceBadge mode={catalogBadgeMode} />
            </div>
            <div className={gridClass}>
              {activeProducts.map((product) => {
                const asset = getImageAssetByPath(product.image);

                return (
                  <Link
                    key={product.slug}
                    href={`/products/${product.slug}`}
                    className="group grid content-start overflow-hidden border border-border bg-[var(--surface-paper)] text-text no-underline shadow-[var(--shadow-luxury-sm)]"
                  >
                    <div className="relative aspect-[16/10] max-h-[13.5rem] w-full overflow-hidden">
                      {asset ? (
                        <ResponsiveImage
                          asset={asset}
                          alt={product.heroAlt}
                          className="h-full w-full object-cover saturate-[0.86] transition duration-[var(--motion-slow)] ease-[var(--ease-luxury)] group-hover:scale-[1.012]"
                          sizes="(max-width: 960px) 100vw, 34vw"
                        />
                      ) : (
                        <img
                          src={publicImageUrl(product.image)}
                          alt={product.heroAlt}
                          className="h-full w-full object-cover saturate-[0.86] transition duration-[var(--motion-slow)] ease-[var(--ease-luxury)] group-hover:scale-[1.012]"
                          loading="lazy"
                        />
                      )}
                      {asset ? <ImageStatusLabel asset={asset} language={language} /> : null}
                    </div>
                    <div className="grid gap-5 p-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[0.68rem] font-[650] uppercase tracking-[0.2em] text-accent-strong">
                            {product.role}
                          </span>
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
                        <h2 className="mt-2 mb-0 font-display text-[clamp(1.35rem,2.1vw,1.9rem)] font-[430] leading-[1.08] text-text">
                          {product.name}
                        </h2>
                        <p className="mt-2.5 mb-0 text-[0.86rem] leading-[1.62] text-text-muted">{product.shortDescription}</p>
                        <p className="mt-2 mb-0 text-[0.75rem] font-[600] text-accent-strong">{product.priceLabel}</p>
                      </div>
                      <span className="inline-flex items-center gap-2 text-[0.82rem] font-[650] text-[var(--accent)]">
                        {copy.explore}
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </EditorialSection>
      ) : null}

      {/* Craftsmanship Pillars Section — hides if entire product catalog is unpublished */}
      {activeProducts.length > 0 ? (
        <EditorialSection>
          <div className="grid gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <ProductStatement
                eyebrow={craftsmanshipPillars[language].eyebrow}
                title={craftsmanshipPillars[language].title}
                text={craftsmanshipPillars[language].subtitle}
              />
              <ContentSourceBadge mode="editorial-static" />
            </div>
            <div className="grid grid-cols-2 gap-6 max-[850px]:grid-cols-1">
              {craftsmanshipPillars[language].pillars.map((pillar) => {
                const Icon = pillarIcons[pillar.iconName];
                return (
                  <article
                    key={pillar.title}
                    className="group grid overflow-hidden rounded-[var(--radius-sm)] border border-border bg-[var(--surface-paper)] shadow-[var(--shadow-luxury-sm)] transition duration-[var(--motion-normal)] ease-[var(--ease-luxury)] hover:border-[var(--accent)]"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-[var(--senova-forest-black)]">
                      <img
                        src={publicImageUrl(pillar.image)}
                        alt={pillar.title}
                        className="h-full w-full object-cover saturate-[0.8] transition duration-[var(--motion-slow)] ease-[var(--ease-luxury)] group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(16,26,22,0.65)_100%)]" />
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[rgba(255,255,255,0.2)] bg-[rgba(16,26,22,0.7)] px-2.5 py-1 text-[0.68rem] font-[600] uppercase tracking-[0.14em] text-[var(--accent-gold)] backdrop-blur-sm">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {pillar.tag}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="m-0 font-display text-[clamp(1.15rem,2vw,1.4rem)] font-[450] text-text">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 mb-0 text-[0.78rem] font-[600] tracking-[0.04em] text-[var(--accent)]">
                        {pillar.tagline}
                      </p>
                      <p className="mt-2.5 mb-0 text-[0.85rem] leading-[1.68] text-text-muted">
                        {pillar.text}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </EditorialSection>
      ) : null}

      <EditorialSection className="bg-[var(--surface)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-8 max-[760px]:grid-cols-1">
          <ProductStatement
            eyebrow={language === "vi" ? "Dịch vụ Senova" : "Concierge"}
            title={copy.closingTitle}
            text={copy.closingText}
          />
          <LuxuryButton
            href={featuredProduct ? `/products/${featuredProduct.slug}` : "/order-request"}
            variant="primary"
          >
            {copy.preorder}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </LuxuryButton>
        </div>
      </EditorialSection>
    </div>
  );
}
