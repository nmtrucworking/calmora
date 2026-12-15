import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { SectionEyebrow } from "@shared/components/luxury/SectionEyebrow";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { resolvePublicProduct, sortCatalogProducts } from "@features/products/utils/resolvePublicProduct";
import { heroImageVariants, revealVariants, staggerVariants } from "@shared/motion/animationSystem";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";
import { publicImageUrl } from "@shared/utils/publicImageUrl";

type LuxuryHeroProps = {
  content: LuxuryLandingCopy["hero"];
};

export function LuxuryHero({ content }: LuxuryHeroProps) {
  const { language } = useLanguage();
  const { products, catalogSource, isLoading, getProductBySlug } = useProductCatalog();
  const petalPack = getProductBySlug("petal-pack");
  const fallbackActive = sortCatalogProducts(products)[0];
  const heroProduct = petalPack
    ? resolvePublicProduct(petalPack, language, catalogSource)
    : fallbackActive
      ? resolvePublicProduct(fallbackActive, language, catalogSource)
      : undefined;
  const heroImage = heroProduct?.image ?? "/assets/products/petal-pack-optimized.jpg";
  const primaryHref = petalPack
    ? content.primary.href
    : heroProduct
      ? `/products/${heroProduct.slug}`
      : "/products";
  const primaryLabel = petalPack
    ? content.primary.label
    : heroProduct
      ? language === "vi"
        ? `Khám phá ${heroProduct.name}`
        : `Explore ${heroProduct.name}`
      : language === "vi"
        ? "Xem danh mục"
        : "View collection";

  return (
    <motion.section
      id="top"
      initial="hidden"
      animate="visible"
      variants={staggerVariants(0.14, 0.12)}
      className="relative min-h-[100svh] overflow-hidden bg-[var(--senova-forest-black)] px-6 pt-20 pb-8 text-text-inverse max-[760px]:px-4 max-[760px]:pt-18 max-[760px]:pb-6"
    >
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,26,22,0.92)_0%,rgba(16,26,22,0.72)_42%,rgba(16,26,22,0.18)_100%)]" />
      <motion.img
        src={publicImageUrl(heroImage)}
        alt={heroProduct?.heroAlt ?? content.imageAlt}
        variants={heroImageVariants}
        className="absolute inset-y-0 right-0 h-full w-[62%] [--hero-image-opacity:0.8] object-cover object-center saturate-[0.72] max-[900px]:w-full max-[900px]:[--hero-image-opacity:0.42]"
        decoding="async"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,26,22,0.26)_0%,rgba(16,26,22,0.04)_42%,rgba(16,26,22,0.72)_100%)]" />

      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-7rem)] max-w-[var(--page-max)] items-end pb-5">
        <div className="max-w-[42rem]">
          <motion.div variants={revealVariants} className="flex flex-wrap items-center gap-2.5">
            <SectionEyebrow className="text-accent-gold">
              {petalPack || !heroProduct ? content.eyebrow : `${heroProduct.name} · Senova`}
            </SectionEyebrow>
            {!isLoading ? (
              <ContentSourceBadge
                mode={catalogSource === "api" ? "hybrid-product" : "mock-fallback"}
                inverse
              />
            ) : null}
          </motion.div>
          <motion.h1
            variants={revealVariants}
            className="mt-3 mb-0 font-display text-[clamp(2rem,min(4.2vw,5.6vh),3.55rem)] font-[420] leading-[1.06] text-text-inverse"
          >
            {content.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </motion.h1>
          <motion.p
            variants={revealVariants}
            className="mt-4 mb-0 max-w-[33rem] text-[clamp(0.92rem,1.2vw,1.02rem)] leading-[1.7] text-text-inverse-muted"
          >
            {petalPack && heroProduct?.isAdminCustomized ? heroProduct.shortDescription : content.description}
          </motion.p>
          <motion.div variants={revealVariants} className="mt-6 flex flex-wrap items-center gap-4">
            <LuxuryButton href={primaryHref} variant="dark">
              {primaryLabel}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </LuxuryButton>
            <LuxuryButton href={content.secondary.href} variant="light">
              {content.secondary.label}
            </LuxuryButton>
          </motion.div>
        </div>

        <motion.p
          variants={revealVariants}
          className="absolute right-0 bottom-0 m-0 text-[0.68rem] uppercase tracking-[0.24em] text-text-inverse-soft max-[760px]:hidden"
        >
          {content.scrollHint}
        </motion.p>
      </div>
    </motion.section>
  );
}
