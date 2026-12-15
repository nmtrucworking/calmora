import { ArrowRight } from "lucide-react";
import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { StaggerContainer, StaggerItem } from "@shared/components/ui/ZenMotion";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";
import type { Language } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { Link } from "@app/router/RouterContext";
import { getImageAssetByPath } from "@features/content/imageManifest";
import { ResponsiveImage } from "@shared/components/media/ResponsiveImage";
import { ImageStatusLabel } from "@shared/components/media/ImageStatusLabel";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import {
  resolvePublicProduct,
  sortCatalogProducts,
} from "@features/products/utils/resolvePublicProduct";

type CollectionShowcaseProps = {
  content: LuxuryLandingCopy["collection"];
  language: Language;
};

export function CollectionShowcase({ content, language }: CollectionShowcaseProps) {
  const { products, catalogSource, isLoading } = useProductCatalog();
  const activeProducts = sortCatalogProducts(products).map((item) =>
    resolvePublicProduct(item, language, catalogSource),
  );

  if (!isLoading && activeProducts.length === 0) {
    return null;
  }

  const gridClass =
    activeProducts.length === 1
      ? "grid max-w-[36rem] grid-cols-1 gap-5"
      : activeProducts.length === 2
        ? "grid grid-cols-2 gap-5 max-[820px]:grid-cols-1"
        : "grid grid-cols-[1.25fr_0.88fr_0.88fr] gap-5 max-[960px]:grid-cols-1";

  return (
    <EditorialSection className="bg-[var(--page-bg)]">
      <div className="grid gap-8">
        <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] gap-6 max-[900px]:grid-cols-1">
          <div>
            <div className="mb-2">
              <ContentSourceBadge
                mode={catalogSource === "api" ? "admin-live" : "mock-fallback"}
              />
            </div>
            <ProductStatement eyebrow={content.eyebrow} title={content.title} text={content.text} />
          </div>
          <div className="self-end justify-self-end max-[900px]:justify-self-start">
            <LuxuryButton href="/products" variant="primary">
              {language === "vi" ? "Xem toàn bộ bộ sưu tập" : "View full collection"}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </LuxuryButton>
          </div>
        </div>

        <StaggerContainer className={gridClass} staggerDelay={0.1}>
          {activeProducts.map((product) => {
            const asset = getImageAssetByPath(product.image);

            return (
              <StaggerItem key={product.slug} className="h-full">
                <Link
                  href={`/products/${product.slug}`}
                  className="group grid h-full min-h-[21rem] content-start overflow-hidden border border-border bg-[var(--surface-paper)] text-text no-underline shadow-[var(--shadow-luxury-sm)] transition-[border-color,box-shadow,transform] duration-[700ms] ease-[var(--ease-luxury)] hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-luxury-md)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div className="relative aspect-[16/10] max-h-[13.5rem] w-full overflow-hidden">
                    {asset ? (
                      <ResponsiveImage
                        asset={asset}
                        alt={product.heroAlt}
                        className="h-full w-full object-cover saturate-[0.86] transition duration-[var(--motion-slow)] ease-[var(--ease-luxury)] group-hover:scale-[1.012] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        sizes="(max-width: 960px) 100vw, 34vw"
                      />
                    ) : (
                      <img
                        src={publicImageUrl(product.image)}
                        alt={product.heroAlt}
                        className="h-full w-full object-cover saturate-[0.86] transition duration-[var(--motion-slow)] ease-[var(--ease-luxury)] group-hover:scale-[1.012] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        loading="lazy"
                      />
                    )}
                    {asset ? <ImageStatusLabel asset={asset} language={language} /> : null}
                  </div>
                  <div className="grid content-between gap-5 p-5">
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
                      <h3 className="mt-2 mb-0 font-display text-[clamp(1.35rem,2.1vw,1.9rem)] font-[430] leading-[1.08] text-primary-strong">
                        {product.name}
                      </h3>
                      <p className="mt-2.5 mb-0 text-[0.86rem] leading-[1.62] text-text-muted">{product.shortDescription}</p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[0.82rem] font-[650] text-primary-strong transition-[gap] duration-300 ease-[var(--ease-luxury)] group-hover:gap-3 motion-reduce:transition-none">
                      {product.secondaryAction.label}
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </EditorialSection>
  );
}
