import {
  ArrowDownRight,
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
import styles from "./PublicEditorialPage.module.css";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import type { InfoBlock } from "@features/content/sitePages";

type Action = { label: string; href: string };

type Props = {
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  blocks: InfoBlock[];
  action?: Action;
  secondaryAction?: Action;
  closingTitle?: string;
  closingText?: string;
  children?: React.ReactNode;
};

function BlockIcon({ name }: { name?: string }) {
  const iconProps = { size: 15, "aria-hidden": "true" as const };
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

const visualByPath: Record<string, string> = {
  "/seasonal": "/assets/brand/about/calmora-material-hero-1440.webp",
  "/privacy": "/assets/brand/about/calmora-process-01-1440.webp",
  "/terms": "/assets/brand/about/calmora-process-01-1440.webp",
  "/corporate-gifting": "/assets/products/gift-set-1440.webp",
  "/concierge": "/assets/brand/about/calmora-material-hero-1440.webp",
  "/private-tasting": "/assets/UX/petal-pack/brew.png",
  "/shipping": "/assets/products/classic-pack-1440.webp",
  "/returns": "/assets/products/gift-set-1440.webp",
  "/faq": "/assets/UX/petal-pack/open.png",
  "/care": "/assets/UX/petal-pack/sense.png",
};

export function PublicEditorialPage({ path, eyebrow, title, description, blocks, action, secondaryAction, closingTitle, closingText, children }: Props) {
  const { language } = useLanguage();
  const isPolicy = ["/privacy", "/terms", "/shipping", "/returns", "/faq", "/care"].includes(path);
  const introTitle = isPolicy
    ? (language === "vi" ? "Thông tin cần biết, trình bày rõ ràng." : "The details, clearly considered.")
    : (language === "vi" ? "Từng chi tiết làm nên trải nghiệm." : "Every detail shapes the experience.");
  const finalTitle = language === "vi" ? "Hãy bắt đầu cuộc trò chuyện." : "Begin the conversation.";
  const visual = visualByPath[path] ?? "/assets/brand/about/calmora-material-hero-1440.webp";
  return (
    <article className={styles.page} data-policy={isPolicy}>
      <section className={styles.hero}>
        <div className={styles.heroVisual} aria-hidden="true"><img src={publicImageUrl(visual)} alt="" fetchPriority="high" /></div>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}><span className={styles.eyebrowLine} />{eyebrow}</p>
          <h1>{title}</h1>
          <p className={styles.heroDescription}>{description}</p>
          {action ? <Link href={action.href} className={styles.heroAction}>{action.label}<ArrowRight size={16} aria-hidden="true" /></Link> : null}
        </div>
        <div className={styles.heroFoot} aria-hidden="true"><span>SENOVA / CALMORA</span><span>EST. VIETNAM</span></div>
      </section>

      <section className={styles.intro}>
        <div className={styles.introMark} aria-hidden="true">S<span>•</span></div>
        <div>
          <p className={styles.eyebrow}>{language === "vi" ? "Khám phá chi tiết" : "Explore the details"}</p>
          <h2>{introTitle}</h2>
        </div>
        <p>{closingText ?? description}</p>
      </section>

      <section className={styles.chapters} aria-label={language === "vi" ? "Nội dung chi tiết" : "Details"}>
        {blocks.map((block, index) => (
          <article className={styles.chapter} key={`${block.title}-${index}`}>
            <div className={styles.chapterHead}>
              <div className="flex items-center gap-2.5">
                <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.chapterLabel}>{block.label || (language === "vi" ? "Chương" : "Chapter")}</span>
              </div>
              <div className={styles.iconBadge}>
                <BlockIcon name={block.iconName} />
              </div>
            </div>

            {block.image ? (
              <div className={styles.chapterVisual}>
                <img src={publicImageUrl(block.image)} alt={block.imageAlt || block.title} loading="lazy" />
              </div>
            ) : null}

            {block.tag ? <span className={styles.chapterTag}>{block.tag}</span> : null}
            <h3>{block.title}</h3>
            <p>{block.text}</p>

            {block.detail ? (
              <div className={styles.chapterDetail}>
                <span className={styles.detailBullet} />
                <span>{block.detail}</span>
              </div>
            ) : null}
            <ArrowDownRight className={styles.chapterArrow} size={20} aria-hidden="true" />
          </article>
        ))}
      </section>

      {children}

      {action ? <section className={styles.closing}>
        <div><p className={styles.eyebrow}>SENOVA / CALMORA</p><h2>{closingTitle ?? finalTitle}</h2><p>{closingText ?? description}</p></div>
        <div className={styles.closingActions}><Link href={action.href} className={styles.closingPrimary}>{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>{secondaryAction ? <Link href={secondaryAction.href} className={styles.closingSecondary}>{secondaryAction.label}</Link> : null}</div>
      </section> : null}
    </article>
  );
}
