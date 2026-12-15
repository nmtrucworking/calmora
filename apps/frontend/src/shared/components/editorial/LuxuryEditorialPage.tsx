import { publicImageUrl, publicImageSrcSet } from "@shared/utils/publicImageUrl";
import {
  ArrowRight,
  Clock,
  Compass,
  Droplets,
  Eye,
  Feather,
  Flame,
  Flower2,
  Gift,
  Heart,
  Leaf,
  ShieldCheck,
  Sparkles,
  SunMedium,
} from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";
import { getImageAssetByPath } from "@features/content/imageManifest";
import { resolvePublicProduct, sortCatalogProducts } from "@features/products/utils/resolvePublicProduct";
import styles from "./LuxuryEditorialPage.module.css";
import type { InfoBlock } from "@features/content/sitePages";

type EditorialBlock = InfoBlock;

function RitualIcon({ name }: { name?: string }) {
  const iconProps = { size: 14, "aria-hidden": "true" as const };
  switch (name) {
    case "eye": return <Eye {...iconProps} />;
    case "sparkles": return <Sparkles {...iconProps} />;
    case "flame": return <Flame {...iconProps} />;
    case "clock": return <Clock {...iconProps} />;
    case "droplets": return <Droplets {...iconProps} />;
    case "sun": return <SunMedium {...iconProps} />;
    case "feather": return <Feather {...iconProps} />;
    case "leaf": return <Leaf {...iconProps} />;
    case "compass": return <Compass {...iconProps} />;
    case "shield": return <ShieldCheck {...iconProps} />;
    case "flower": return <Flower2 {...iconProps} />;
    case "gift": return <Gift {...iconProps} />;
    case "heart": return <Heart {...iconProps} />;
    default: return <Sparkles {...iconProps} />;
  }
}

type EditorialAction = {
  label: string;
  href: string;
};

type LuxuryEditorialPageProps = {
  blocks: EditorialBlock[];
  description: string;
  eyebrow: string;
  primaryAction: EditorialAction;
  secondaryAction?: EditorialAction;
  title: string;
  variant: "gifting" | "ritual";
};

const editorialCopy = {
  vi: {
    ritual: {
      sequenceEyebrow: "Liên Trà Hoà Thức",
      sequenceTitle: "Lục thức giao hoà. Một khoảng trà tĩnh tại.",
      statement: "Sen trà giao hoà trong từng chuyển động; chuyện Việt ngân nga giữa khoảng tĩnh đợi.",
      editEyebrow: "Hệ sinh thái Giữ — Mở — Trao",
      editTitle: "Ba hình thức tiếp nối Liên Trà Hoà Thức.",
      closing: "Quét mã QR ngay khi mở hộp hoặc chọn sản phẩm phù hợp với nhịp thưởng trà của bạn.",
    },
    gifting: {
      sequenceEyebrow: "Nghệ thuật trao tặng",
      sequenceTitle: "Ba chi tiết làm nên một món quà.",
      statement: "Điều được nhớ lại không chỉ là món quà, mà là cách nó được trao.",
      editEyebrow: "Senova Gifting",
      editTitle: "Một lời nhắn được chuẩn bị bằng hương sen.",
      closing: "Hãy để Senova chuẩn bị món quà theo đúng người nhận và thời điểm trao.",
    },
  },
  en: {
    ritual: {
      sequenceEyebrow: "Liên Trà Hoà Thức · Lotus–Tea Harmony Ritual",
      sequenceTitle: "Six movements in harmony. One mindful tea pause.",
      statement: "Lotus and tea meet in every gesture; Vietnamese stories echo within the quiet wait.",
      editEyebrow: "Keep — Open — Share Ecosystem",
      editTitle: "Three expressions carrying Liên Trà Hoà Thức forward.",
      closing: "Scan your package QR upon unboxing or choose the expression that suits your rhythm.",
    },
    gifting: {
      sequenceEyebrow: "The art of gifting",
      sequenceTitle: "Three details shape a memorable gift.",
      statement: "What remains is not only the gift, but the way it was given.",
      editEyebrow: "Senova Gifting",
      editTitle: "A message prepared through the scent of lotus.",
      closing: "Let Senova prepare the gift around its recipient and moment.",
    },
  },
} as const;

export function LuxuryEditorialPage({
  blocks,
  description,
  eyebrow,
  primaryAction,
  secondaryAction,
  title,
  variant,
}: LuxuryEditorialPageProps) {
  const { language } = useLanguage();
  const { products, catalogSource, getProductBySlug } = useProductCatalog();
  const copy = editorialCopy[language][variant];
  const isRitual = variant === "ritual";
  const activeProducts = sortCatalogProducts(products).map((item) =>
    resolvePublicProduct(item, language, catalogSource),
  );
  const secondaryProductSlug = secondaryAction?.href.startsWith("/experience/")
    ? secondaryAction.href.split("/")[2]
    : secondaryAction?.href.startsWith("/products/")
      ? secondaryAction.href.split("/")[2]
      : undefined;
  const resolvedSecondaryAction =
    secondaryAction && (!secondaryProductSlug || getProductBySlug(secondaryProductSlug))
      ? secondaryAction
      : undefined;

  return (
    <article className={styles.page} data-variant={variant}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className={styles.eyebrow}>{eyebrow}</p>
            <ContentSourceBadge mode="editorial-static" inverse />
          </div>
          <h1>{title}</h1>
          <p className={styles.heroDescription}>{description}</p>
        </div>
        <div className={styles.heroMedia} aria-hidden="true">
          <picture>
            {!isRitual ? (
              <source
                type="image/webp"
                srcSet={publicImageSrcSet("/assets/products/gift-set-720.webp 720w, /assets/products/gift-set-1440.webp 1440w")}
              />
            ) : null}
            <img
              src={publicImageUrl(isRitual ? "/assets/UX/petal-pack/brew.png" : "/assets/products/gift-set-optimized.jpg")}
              alt=""
              fetchPriority="high"
            />
          </picture>
        </div>
        <span className={styles.heroIndex} aria-hidden="true">S / 01</span>
      </section>

      <section className={styles.sequence} aria-label={copy.sequenceTitle}>
        <header className={styles.sequenceHeader}>
          <p className={styles.eyebrow}>{copy.sequenceEyebrow}</p>
          <h2>{copy.sequenceTitle}</h2>
        </header>
        <div className={styles.sequenceList}>
          {blocks.map((block, index) => (
            <article className={styles.sequenceItem} key={`${block.label ?? ""}-${block.title}`}>
              <div className="flex flex-col items-start gap-2">
                <span className={styles.sequenceNumber}>{String(index + 1).padStart(2, "0")}</span>
                <span className="grid h-7 w-7 place-items-center rounded-full border border-accent-gold/40 bg-accent-gold/10 text-accent-strong">
                  <RitualIcon name={block.iconName} />
                </span>
              </div>

              {block.image ? (
                <div className="relative aspect-[4/3] w-full max-w-[14rem] overflow-hidden rounded-[var(--radius-sm,4px)] border border-border bg-surface">
                  <img
                    src={publicImageUrl(block.image)}
                    alt={block.imageAlt || block.title}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    loading="lazy"
                  />
                </div>
              ) : null}

              <div className="grid gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {block.label ? <p className="m-0 text-[0.65rem] font-[750] uppercase tracking-[0.16em] text-accent-strong">{block.label.replace(/^\d+\s*\/\s*/, "")}</p> : null}
                  {block.tag ? <span className="rounded bg-accent-gold/15 px-2 py-0.5 text-[0.65rem] font-[700] uppercase tracking-[0.1em] text-primary-strong">{block.tag}</span> : null}
                </div>
                <h3 className="m-0 font-display text-[1.18rem] font-[450] text-primary-strong">{block.title}</h3>
                <p className="m-0 text-[0.84rem] leading-relaxed text-text-muted">{block.text}</p>
                {block.detail ? (
                  <p className="m-0 mt-1 flex items-center gap-1.5 text-[0.74rem] text-text-soft">
                    <span className="h-1 w-1 rounded-full bg-accent-gold" />
                    <span>{block.detail}</span>
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.statement}>
        <div className={styles.statementImage} aria-hidden="true">
          <img
            src={publicImageUrl(isRitual ? "/assets/UX/petal-pack/sense.png" : "/assets/products/gift-set-optimized.jpg")}
            alt=""
            loading="lazy"
          />
        </div>
        <blockquote>{copy.statement}</blockquote>
      </section>

      {isRitual ? (
        activeProducts.length > 0 ? (
          <section className={styles.productEdit}>
            <header>
              <div>
                <p className={styles.eyebrow}>{copy.editEyebrow}</p>
                <div className="mt-2">
                  <ContentSourceBadge mode={catalogSource === "api" ? "admin-live" : "mock-fallback"} />
                </div>
              </div>
              <h2>{copy.editTitle}</h2>
            </header>
            <div
              className={styles.productRail}
              style={{
                gridTemplateColumns:
                  activeProducts.length === 1
                    ? "minmax(0, 1fr)"
                    : activeProducts.length === 2
                      ? "repeat(2, minmax(0, 1fr))"
                      : undefined,
              }}
            >
              {activeProducts.map((product) => {
                const asset = getImageAssetByPath(product.image);
                const webpSource = asset?.sources.find((source) => source.type === "image/webp");
                return (
                  <Link className={styles.productMoment} href={`/products/${product.slug}`} key={product.slug}>
                    <picture>
                      {webpSource ? (
                        <source type="image/webp" srcSet={publicImageSrcSet(webpSource.srcSet)} />
                      ) : null}
                      <img src={publicImageUrl(product.image)} alt={product.heroAlt} loading="lazy" />
                    </picture>
                    <span>{product.name}<ArrowRight aria-hidden="true" /></span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null
      ) : (
        <section className={styles.giftingInterlude}>
          <p className={styles.eyebrow}>{copy.editEyebrow}</p>
          <h2>{copy.editTitle}</h2>
        </section>
      )}

      <section className={styles.closing}>
        <p>{copy.closing}</p>
        <div className={styles.actions}>
          <Link href={primaryAction.href} className={styles.primaryAction}>
            {primaryAction.label}<ArrowRight aria-hidden="true" />
          </Link>
          {resolvedSecondaryAction ? (
            <Link href={resolvedSecondaryAction.href} className={styles.secondaryAction}>
              {resolvedSecondaryAction.label}
            </Link>
          ) : null}
        </div>
      </section>
    </article>
  );
}
