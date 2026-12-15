import { Link } from "@app/router/RouterContext";
import type { StandardPageContent } from "@features/content/sitePages";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { resolvePublicProduct, sortCatalogProducts } from "@features/products/utils/resolvePublicProduct";
import { LuxuryEditorialPage } from "@shared/components/editorial/LuxuryEditorialPage";
import { PublicEditorialPage } from "@shared/components/editorial/PublicEditorialPage";
import { publicImageUrl } from "@shared/utils/publicImageUrl";

export default function StandardPage({ content, showProducts = false }: { content: StandardPageContent; showProducts?: boolean }) {
  const { language } = useLanguage();
  const { products, catalogSource, getProductBySlug } = useProductCatalog();
  if (content.path === "/ritual" && content.cta) {
    return <LuxuryEditorialPage variant="ritual" blocks={content.blocks} description={content.description} eyebrow={content.eyebrow} title={content.title} primaryAction={content.cta.primary} secondaryAction={content.cta.secondary} />;
  }
  const activeProducts = sortCatalogProducts(products).map((item) =>
    resolvePublicProduct(item, language, catalogSource),
  );
  const secondaryProductSlug = content.cta?.secondary?.href.startsWith("/products/")
    ? content.cta.secondary.href.split("/")[2]
    : undefined;
  const resolvedSecondary =
    content.cta?.secondary && (!secondaryProductSlug || getProductBySlug(secondaryProductSlug))
      ? content.cta.secondary
      : undefined;

  return <PublicEditorialPage
    path={content.path}
    eyebrow={content.eyebrow}
    title={content.title}
    description={content.description}
    blocks={content.blocks}
    action={content.cta?.primary}
    secondaryAction={resolvedSecondary}
    closingTitle={content.cta?.title}
    closingText={content.cta?.text}
  >
    {showProducts && activeProducts.length > 0 ? (
      <section
        className="mx-auto mb-[clamp(3rem,6vh,5rem)] grid w-[min(100%-4rem,82rem)] gap-4"
        aria-label={language === "vi" ? "Sản phẩm liên quan" : "Related products"}
      >
        <div className="flex justify-end">
          <ContentSourceBadge mode={catalogSource === "api" ? "admin-live" : "mock-fallback"} />
        </div>
        <div
          className={`grid gap-4 max-[760px]:grid-cols-1 ${
            activeProducts.length === 1
              ? "max-w-[28rem] grid-cols-1"
              : activeProducts.length === 2
                ? "grid-cols-2"
                : "grid-cols-3"
          }`}
        >
          {activeProducts.map((product) => (
            <Link href={`/products/${product.slug}`} key={product.slug} className="group overflow-hidden border border-border-strong bg-surface-strong text-inherit no-underline">
              <div className="grid aspect-[16/10] place-items-center overflow-hidden bg-[var(--senova-paper-200)]">
                <img src={publicImageUrl(product.image)} alt={product.heroAlt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <span className="text-[.7rem] font-bold uppercase tracking-[.18em] text-accent-strong">{product.role}</span>
                <h3 className="mt-2 mb-1 font-display text-[1.5rem] text-primary-strong">{product.name}</h3>
                <p className="m-0 text-sm leading-6 text-text-muted">{product.shortDescription}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    ) : null}
  </PublicEditorialPage>;
}
