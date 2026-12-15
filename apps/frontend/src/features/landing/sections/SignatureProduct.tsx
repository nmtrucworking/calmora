import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { ImageReveal } from "@shared/components/luxury/ImageReveal";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { StaggerContainer, StaggerItem } from "@shared/components/ui/ZenMotion";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { resolvePublicProduct } from "@features/products/utils/resolvePublicProduct";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";

type SignatureProductProps = {
  content: LuxuryLandingCopy["signature"];
};

export function SignatureProduct({ content }: SignatureProductProps) {
  const { language } = useLanguage();
  const { getProductBySlug, catalogSource, isLoading } = useProductCatalog();
  const petalPackRaw = getProductBySlug("petal-pack");

  // Hide signature Petal Pack block when Admin switches Petal Pack to Draft / Archived
  if (!isLoading && !petalPackRaw) {
    return null;
  }

  const petalPack = petalPackRaw
    ? resolvePublicProduct(petalPackRaw, language, catalogSource)
    : undefined;
  const displayTitle = petalPack?.isAdminCustomized ? petalPack.tagline : content.title;
  const displayText = petalPack?.isAdminCustomized ? petalPack.shortDescription : content.text;

  return (
    <EditorialSection className="bg-[var(--page-bg)]">
      <div className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] items-center gap-[clamp(1.75rem,4.5vw,4rem)] max-[900px]:grid-cols-1">
        <ImageReveal
          src={publicImageUrl(petalPack?.image ?? "/assets/products/petal-pack-optimized.jpg")}
          alt={petalPack?.heroAlt ?? content.imageAlt}
          className="aspect-[4/5] max-h-[min(30rem,62svh)] w-full"
          imageClassName="object-center"
          loading="eager"
        />
        <div>
          <div className="mb-2">
            <ContentSourceBadge
              mode={catalogSource === "mock-fallback" ? "mock-fallback" : "hybrid-product"}
            />
          </div>
          <ProductStatement eyebrow={content.eyebrow} title={displayTitle} text={displayText} />
          <StaggerContainer className="mt-6 grid gap-2" staggerDelay={0.08}>
            {content.steps.map((step, index) => (
              <StaggerItem
                key={step}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline border-t border-border py-2.5"
              >
                <span className="font-display text-[1.15rem] text-accent-strong">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[0.9rem] leading-[1.55] text-text-muted">{step}</span>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </div>
    </EditorialSection>
  );
}
