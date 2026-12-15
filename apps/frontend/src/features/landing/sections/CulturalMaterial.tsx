import { DarkSection } from "@shared/components/luxury/DarkSection";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { StaggerContainer, StaggerItem } from "@shared/components/ui/ZenMotion";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";

type CulturalMaterialProps = {
  content: LuxuryLandingCopy["culture"];
};

export function CulturalMaterial({ content }: CulturalMaterialProps) {
  return (
    <DarkSection>
      <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] gap-[clamp(1.75rem,5vw,4rem)] max-[900px]:grid-cols-1">
        <div>
          <div className="mb-2">
            <ContentSourceBadge mode="editorial-static" inverse />
          </div>
          <ProductStatement eyebrow={content.eyebrow} title={content.title} text={content.text} dark />
        </div>
        <StaggerContainer className="grid gap-3" staggerDelay={0.08}>
          {content.points.map((point) => (
            <StaggerItem key={point.title} className="border-t border-[rgba(243,239,229,0.16)] py-4">
              <h3 className="m-0 font-display text-[clamp(1.2rem,2.1vw,1.6rem)] font-[430] text-text-inverse">
                {point.title}
              </h3>
              <p className="mt-2 mb-0 text-[0.88rem] leading-[1.68] text-text-inverse-muted">{point.text}</p>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </DarkSection>
  );
}
