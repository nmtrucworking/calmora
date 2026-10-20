import { Link } from "@app/router/RouterContext";
import type { StandardPageContent } from "@features/content/sitePages";
import { products } from "@features/products/data/products";
import { getLocalizedProducts } from "@features/content/i18n";
import { useLanguage } from "@app/providers/LanguageContext";
import { LuxuryEditorialPage } from "@shared/components/editorial/LuxuryEditorialPage";
import { PublicEditorialPage } from "@shared/components/editorial/PublicEditorialPage";
import { publicImageUrl } from "@shared/utils/publicImageUrl";

export default function StandardPage({ content, showProducts = false }: { content: StandardPageContent; showProducts?: boolean }) {
  const { language } = useLanguage();
  if (content.path === "/ritual" && content.cta) {
    return <LuxuryEditorialPage variant="ritual" blocks={content.blocks} description={content.description} eyebrow={content.eyebrow} title={content.title} primaryAction={content.cta.primary} secondaryAction={content.cta.secondary} />;
  }
  return <PublicEditorialPage
    path={content.path}
    eyebrow={content.eyebrow}
    title={content.title}
    description={content.description}
    blocks={content.blocks}
    action={content.cta?.primary}
    secondaryAction={content.cta?.secondary}
    closingTitle={content.cta?.title}
    closingText={content.cta?.text}
  >
    {showProducts ? <section className="mx-auto mb-[clamp(5rem,9vw,9rem)] grid w-[min(100%-4rem,82rem)] grid-cols-3 gap-4 max-[760px]:grid-cols-1" aria-label={language === "vi" ? "Sản phẩm liên quan" : "Related products"}>
      {getLocalizedProducts(products, language).map((product) => <Link href={product.href} key={product.slug} className="group overflow-hidden border border-border-strong bg-surface-strong text-inherit no-underline">
        <div className="grid aspect-[4/3] place-items-center overflow-hidden bg-[var(--senova-paper-200)]"><img src={publicImageUrl(product.image)} alt={product.heroAlt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
        <div className="p-5"><span className="text-[.7rem] font-bold uppercase tracking-[.18em] text-accent-strong">{product.role}</span><h3 className="mt-2 mb-1 font-display text-[1.7rem] text-primary-strong">{product.name}</h3><p className="m-0 text-sm leading-6 text-text-muted">{product.shortDescription}</p></div>
      </Link>)}
    </section> : null}
  </PublicEditorialPage>;
}
