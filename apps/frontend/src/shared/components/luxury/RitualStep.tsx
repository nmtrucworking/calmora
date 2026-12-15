import { SectionEyebrow } from "./SectionEyebrow";

type RitualStepProps = {
  number: string;
  title: string;
  text: string;
};

export function RitualStep({ number, title, text }: RitualStepProps) {
  return (
    <article className="grid gap-2 border-t border-border-strong pt-3.5 pb-1">
      <div className="flex items-baseline gap-2.5">
        <SectionEyebrow className="shrink-0">{number}</SectionEyebrow>
        <h3 className="m-0 font-display text-[clamp(1.08rem,1.65vw,1.35rem)] font-[460] leading-[1.18] text-primary-strong">
          {title}
        </h3>
      </div>
      <p className="m-0 text-[0.84rem] leading-[1.62] text-text-muted">{text}</p>
    </article>
  );
}
