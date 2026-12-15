import { ArrowRight } from "lucide-react";
import { DarkSection } from "@shared/components/luxury/DarkSection";
import { ImageReveal } from "@shared/components/luxury/ImageReveal";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { resolvePublicProduct } from "@features/products/utils/resolvePublicProduct";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";

type GiftExperienceProps = {
  content: LuxuryLandingCopy["gift"];
};

export function GiftExperience({ content }: GiftExperienceProps) {
  const { language } = useLanguage();
  const { getProductBySlug, catalogSource, isLoading } = useProductCatalog();
  const giftSetRaw = getProductBySlug("gift-set");

  // Hide Gift Set section on homepage when Admin moves Gift Set to Draft / Archived
  if (!isLoading && !giftSetRaw) {
    return null;
  }

  const giftSet = giftSetRaw
    ? resolvePublicProduct(giftSetRaw, language, catalogSource)
    : undefined;
  const displayTitle = giftSet?.isAdminCustomized ? giftSet.tagline : content.title;
  const displayText = giftSet?.isAdminCustomized ? giftSet.shortDescription : content.text;

  return (
    <DarkSection className="bg-[var(--surface-dark-soft)]">
      <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] items-center gap-[clamp(1.75rem,5vw,4rem)] max-[900px]:grid-cols-1">
        <div>
          <div className="mb-2">
            <ContentSourceBadge
              mode={catalogSource === "mock-fallback" ? "mock-fallback" : "hybrid-product"}
              inverse
            />
          </div>
          <ProductStatement eyebrow={content.eyebrow} title={displayTitle} text={displayText} dark />
          <div className="mt-6 flex flex-wrap gap-4">
            <LuxuryButton href={content.primary.href} variant="dark">
              {content.primary.label}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </LuxuryButton>
            <LuxuryButton href={content.secondary.href} variant="light">
              {content.secondary.label}
            </LuxuryButton>
          </div>
        </div>
        <ImageReveal
          src={publicImageUrl(giftSet?.image ?? "/assets/products/gift-set-optimized.jpg")}
          alt={giftSet?.heroAlt ?? "Senova Gift Set with tea, Petal Pack and story card"}
          className="aspect-[16/10] max-h-[min(25rem,54svh)] w-full border-[rgba(243,239,229,0.16)]"
        />
      </div>
    </DarkSection>
  );
}
