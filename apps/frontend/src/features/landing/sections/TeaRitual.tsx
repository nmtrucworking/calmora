import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { ImageReveal } from "@shared/components/luxury/ImageReveal";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { RitualStep } from "@shared/components/luxury/RitualStep";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { StaggerContainer, StaggerItem } from "@shared/components/ui/ZenMotion";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";
import { productLuxuryCopy } from "@features/content/luxuryCopy";
import type { Language } from "@app/providers/LanguageContext";

type TeaRitualProps = {
  content: LuxuryLandingCopy["ritual"];
  language: Language;
};

export function TeaRitual({ content, language }: TeaRitualProps) {
  return (
    <EditorialSection className="bg-[var(--surface)]">
      <div className="grid gap-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <ProductStatement eyebrow={content.eyebrow} title={content.title} text={content.text} />
          <ContentSourceBadge mode="editorial-static" />
        </div>
        <StaggerContainer
          className={`grid gap-5 max-[1020px]:grid-cols-2 max-[640px]:grid-cols-1 ${
            content.steps.length === 6 ? "grid-cols-3" : "grid-cols-4"
          }`}
          staggerDelay={0.08}
        >
          {content.steps.map((step) => (
            <StaggerItem key={step.number} className="grid content-start gap-3">
              <ImageReveal
                src={step.image ?? productLuxuryCopy[language][step.productId].image}
                alt={`${step.title} - ${productLuxuryCopy[language][step.productId].heroAlt}`}
                className="aspect-[16/10] max-h-[11.5rem] w-full"
              />
              <RitualStep number={step.number} title={step.title} text={step.text} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </EditorialSection>
  );
}
