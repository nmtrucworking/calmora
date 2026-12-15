import {
  Archive,
  ArrowDown,
  ArrowRight,
  Flower2,
  Gift,
  PackageOpen,
  Sparkles,
  Sprout,
  Waves,
} from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { imageManifest } from "@features/content/imageManifest";
import { ResponsiveImage } from "@shared/components/media/ResponsiveImage";
import { SectionHeading } from "@shared/components/ui/SectionHeading";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { resolvePublicProduct } from "@features/products/utils/resolvePublicProduct";
import { storyContent, type StoryStage, type StoryTimelineItem } from "../data/storyContent";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import { Link } from "@app/router/RouterContext";

const StoryLotusCanvas = lazy(() =>
  import("@shared/components/story/StoryLotusCanvas").then((module) => ({
    default: module.StoryLotusCanvas,
  })),
);

function StageIcon({ name }: { name: StoryStage["iconName"] }) {
  const iconProps = { size: 14, className: "text-accent-strong", "aria-hidden": "true" as const };
  switch (name) {
    case "sprout": return <Sprout {...iconProps} />;
    case "waves": return <Waves {...iconProps} />;
    case "flower": return <Flower2 {...iconProps} />;
    case "sparkles": return <Sparkles {...iconProps} />;
  }
}

function PillarIcon({ name }: { name: StoryTimelineItem["iconName"] }) {
  const iconProps = { size: 16, className: "text-accent-gold", "aria-hidden": "true" as const };
  switch (name) {
    case "archive": return <Archive {...iconProps} />;
    case "package": return <PackageOpen {...iconProps} />;
    case "gift": return <Gift {...iconProps} />;
  }
}

export default function StoryPage() {
  const { language } = useLanguage();
  const { getProductBySlug, catalogSource, isLoading } = useProductCatalog();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const lifeCycleRef = useRef<HTMLElement>(null);
  const content = storyContent[language];
  const visiblePillars = content.pillars
    .map((pillar) => {
      const slug = pillar.href.startsWith("/products/") ? pillar.href.split("/")[2] ?? "" : "";
      const liveProduct = slug ? getProductBySlug(slug) : undefined;
      if (!isLoading && slug && !liveProduct) {
        return null;
      }
      const resolved = liveProduct
        ? resolvePublicProduct(liveProduct, language, catalogSource)
        : undefined;
      return {
        ...pillar,
        role: resolved?.role ?? pillar.role,
        title: resolved?.name ?? pillar.title,
        tagline: resolved?.isAdminCustomized ? resolved.tagline : pillar.tagline,
        text: resolved?.isAdminCustomized ? resolved.shortDescription : pillar.text,
        image: resolved?.isAdminCustomized ? resolved.image : pillar.image,
      };
    })
    .filter((item): item is StoryTimelineItem => item !== null);

  const ui = language === "vi"
    ? {
        scroll: "Cuộn để theo dõi vòng đời của sen",
        aria: "Vòng đời hoa sen",
        loading: "Đang dựng bông sen...",
        progress: "Vòng đời sen",
        fallbackAlt: "Senova Petal Pack thay thế cho hoạt cảnh vòng đời hoa sen",
        explore: "Khám phá tạo tác",
      }
    : {
        scroll: "Scroll through the lotus life cycle",
        aria: "Lotus life cycle",
        loading: "Rendering the lotus...",
        progress: "Lotus life cycle",
        fallbackAlt: "Senova Petal Pack as an alternative to the animated lotus life cycle",
        explore: "Explore creation",
      };

  const { scrollYProgress } = useScroll({
    target: lifeCycleRef,
    offset: ["start start", "end end"],
  });
  const progressScale = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  return (
    <div className="pb-20">
      <header className="grid min-h-[calc(76svh-5rem)] content-center py-12 max-[760px]:min-h-[65svh] max-[760px]:py-8">
        <div className="max-w-[46rem]">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <p className="m-0 text-[0.68rem] font-[700] uppercase tracking-[0.24em] text-accent-strong">
              {content.kicker}
            </p>
            <ContentSourceBadge mode="editorial-static" />
          </div>
          <SectionHeading
            eyebrow={content.eyebrow}
            title={content.title}
            description={content.description}
          />
          <p className="mt-4 mb-0 max-w-[40rem] text-[0.88rem] leading-[1.75] text-text-muted">
            {content.body}
          </p>
          <p className="mt-7 mb-0 inline-flex items-center gap-2 text-[0.68rem] font-[650] uppercase tracking-[0.18em] text-text-soft">
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none text-accent-gold" />
            {ui.scroll}
          </p>
        </div>
      </header>

      {/* Lotus Life Cycle Section */}
      <section
        ref={lifeCycleRef}
        className={
          prefersReducedMotion
            ? "grid gap-8 pb-16"
            : "relative grid grid-cols-[minmax(0,0.9fr)_minmax(22rem,1.1fr)] items-start gap-8 max-[900px]:block"
        }
        aria-label={ui.aria}
      >
        {!prefersReducedMotion ? (
          <div className="sticky top-[5.2rem] z-0 col-start-2 row-start-1 h-[calc(100svh-6.4rem)] overflow-hidden rounded-[var(--radius-md)] border border-border bg-[radial-gradient(circle_at_50%_42%,rgba(255,251,242,0.96),rgba(235,230,216,0.72))] max-[900px]:top-[4.2rem] max-[900px]:h-[54svh]">
            <Suspense
              fallback={
                <div className="grid h-full place-items-center text-text-muted text-xs">
                  {ui.loading}
                </div>
              }
            >
              <StoryLotusCanvas
                className="h-full min-h-0"
                scrollProgress={scrollYProgress}
                showBackdrop
              />
            </Suspense>

            <div
              className="pointer-events-none absolute top-1/2 right-4 z-10 flex -translate-y-1/2 items-center gap-2"
              aria-hidden="true"
            >
              <div className="h-24 w-px overflow-hidden bg-[rgba(31,95,68,0.18)]">
                <motion.div
                  className="h-full w-full origin-top bg-accent-strong"
                  style={{ scaleY: progressScale }}
                />
              </div>
              <span className="[writing-mode:vertical-rl] text-[0.55rem] uppercase tracking-[0.2em] text-text-soft max-[520px]:hidden">
                {ui.progress}
              </span>
            </div>
          </div>
        ) : (
          <figure className="m-0 overflow-hidden rounded-[var(--radius-md)] border border-border bg-[var(--surface-paper)]">
            <ResponsiveImage
              asset={imageManifest["product-petal-pack"]}
              alt={ui.fallbackAlt}
              className="aspect-[4/3] h-full w-full object-cover saturate-[0.86]"
              loading="lazy"
              sizes="(max-width: 980px) 100vw, 50vw"
            />
          </figure>
        )}

        <div
          className={
            prefersReducedMotion
              ? "grid gap-5"
              : "col-start-1 row-start-1 max-[900px]:relative max-[900px]:z-10 max-[900px]:-mt-[54svh]"
          }
        >
          {content.stages.map((stage) => (
            <div
              key={stage.label}
              className={
                prefersReducedMotion
                  ? ""
                  : "grid min-h-[calc(100svh-6.4rem)] content-center py-12 max-[900px]:min-h-[92svh] max-[900px]:content-end max-[900px]:pb-8"
              }
            >
              <article className="max-w-[28rem] rounded-[var(--radius-md)] border border-border bg-[rgba(255,253,248,0.95)] p-4 shadow-sm backdrop-blur-[4px] max-[900px]:border-l-2 max-[900px]:border-l-accent-strong">
                <div className="flex items-center justify-between border-b border-border pb-2.5 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full border border-accent-gold/40 bg-accent-gold/15">
                      <StageIcon name={stage.iconName} />
                    </span>
                    <span className="text-[0.65rem] font-[700] uppercase tracking-[0.16em] text-accent-strong">
                      {stage.label}
                    </span>
                  </div>
                  <span className="rounded bg-accent-gold/15 px-2 py-0.5 text-[0.62rem] font-[700] uppercase tracking-[0.08em] text-primary-strong">
                    {stage.tag}
                  </span>
                </div>

                <div className="relative aspect-[16/9] w-full overflow-hidden rounded border border-border mb-3 bg-surface">
                  <img
                    src={publicImageUrl(stage.image)}
                    alt={stage.title}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <h3 className="m-0 font-display text-[1.15rem] font-[450] text-primary-strong">
                  {stage.title}
                </h3>
                <p className="mt-1.5 mb-0 text-[0.8rem] leading-relaxed text-text-muted">
                  {stage.text}
                </p>

                <div className="mt-3 flex items-center gap-1.5 border-t border-dashed border-border pt-2 text-[0.72rem] text-text-soft">
                  <span className="h-1 w-1 rounded-full bg-accent-gold shrink-0" />
                  <span>{stage.detail}</span>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* The Three Pillars Section: Giữ — Mở — Trao (hides pillars whose products are moved to Draft) */}
      {visiblePillars.length > 0 ? (
        <section className="mt-12 border-t border-border pt-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[36rem]">
              <span className="text-[0.62rem] font-[700] uppercase tracking-[0.22em] text-accent-gold">
                SEN / 03 PILLARS
              </span>
              <h2 className="mt-2 mb-0 font-display text-[clamp(1.5rem,2.5vw,2.05rem)] font-[400] text-primary-strong">
                {content.pillarTitle}
              </h2>
              <p className="mt-2 mb-0 text-[0.84rem] leading-relaxed text-text-muted">
                {content.pillarSubtitle}
              </p>
            </div>
            <ContentSourceBadge
              mode={catalogSource === "mock-fallback" ? "mock-fallback" : "hybrid-product"}
            />
          </div>

          <div
            className={`grid gap-5 max-[880px]:grid-cols-1 ${
              visiblePillars.length === 1
                ? "max-w-[28rem] grid-cols-1"
                : visiblePillars.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
            }`}
          >
            {visiblePillars.map((pillar) => (
            <article
              key={pillar.step}
              className="group flex flex-col justify-between overflow-hidden border border-border bg-surface-strong p-4 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between border-b border-border pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full border border-accent-gold/40 bg-accent-gold/15">
                      <PillarIcon name={pillar.iconName} />
                    </span>
                    <span className="text-[0.68rem] font-[750] uppercase tracking-[0.18em] text-accent-strong">
                      {pillar.step} · {pillar.role}
                    </span>
                  </div>
                </div>

                <div className="relative aspect-[16/10] max-h-[12rem] w-full overflow-hidden rounded border border-border mb-3 bg-surface">
                  <img
                    src={publicImageUrl(pillar.image)}
                    alt={pillar.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <h3 className="m-0 font-display text-[1.25rem] font-[450] text-primary-strong">
                  {pillar.title}
                </h3>
                <p className="mt-1 mb-2 font-display text-[0.85rem] font-[400] italic text-accent-strong">
                  {pillar.tagline}
                </p>
                <p className="m-0 text-[0.8rem] leading-relaxed text-text-muted">
                  {pillar.text}
                </p>
              </div>

              <div className="mt-6 border-t border-border pt-4">
                <Link
                  href={pillar.href}
                  className="inline-flex items-center gap-1.5 text-[0.72rem] font-[650] uppercase tracking-[0.14em] text-primary hover:text-accent-strong transition-colors no-underline"
                >
                  {ui.explore}
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
