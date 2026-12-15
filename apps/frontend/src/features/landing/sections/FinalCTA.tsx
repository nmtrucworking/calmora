import { ArrowRight } from "lucide-react";
import { DarkSection } from "@shared/components/luxury/DarkSection";
import { LuxuryButton } from "@shared/components/luxury/LuxuryButton";
import { SectionEyebrow } from "@shared/components/luxury/SectionEyebrow";
import type { LuxuryLandingCopy } from "@features/content/luxuryCopy";

type FinalCTAProps = {
  content: LuxuryLandingCopy["finalCta"];
};

export function FinalCTA({ content }: FinalCTAProps) {
  return (
    <DarkSection className="bg-[var(--senova-forest-black)]" innerClassName="py-3">
      <div className="max-w-[44rem]">
        <SectionEyebrow className="text-accent-gold">{content.eyebrow}</SectionEyebrow>
        <h2 className="mt-4 mb-0 font-display text-[clamp(1.85rem,3.6vw,3.1rem)] font-[420] leading-[1.08] text-text-inverse">
          {content.title}
        </h2>
        <p className="mt-4 mb-0 max-w-[33rem] text-[0.95rem] leading-[1.72] text-text-inverse-muted">
          {content.text}
        </p>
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
    </DarkSection>
  );
}
