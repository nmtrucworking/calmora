import { useEffect, useMemo } from "react";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { trackEvent } from "@shared/analytics/analytics";
import { PetalPackExperience } from "@features/qr/components/PetalPackExperience";
import type { SenovaProduct } from "@features/products/data/products";
import { DEFAULT_QR_CONTENT_VERSION } from "@shared/api/qrExperience";
import { useLanguage } from "@app/providers/LanguageContext";
import { useQrAccess } from "@features/qr/services/useQrAccess";
import { QrAccessRequiredGate } from "@features/qr/components/QrAccessRequiredGate";
import styles from "./ExperiencePage.module.css";

type ExperiencePageProps = { product?: SenovaProduct };

export default function ExperiencePage({ product }: ExperiencePageProps) {
  const { language } = useLanguage();
  const { search } = useRouter();
  const { hasAccess, grant } = useQrAccess(product?.slug, { requireUrlTicket: true });
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const batchCode = grant?.batchCode || params.get("batch") || "";
  const traceCode = grant?.code || params.get("code") || batchCode;
  const source = params.get("source") ?? "qr";
  const contentVersion = params.get("version") ?? DEFAULT_QR_CONTENT_VERSION;
  const contentViewed = params.get("content") ?? `${product?.slug ?? "senova"}-scan`;

  const copy = language === "vi"
    ? {
        eyebrow: "Liên Trà Hoà Thức",
        notFound: "Không tìm thấy trải nghiệm sản phẩm.",
        noMatch: "Đường dẫn trải nghiệm chưa khớp với sản phẩm Senova.",
        products: "Xem bộ sản phẩm",
      }
    : {
        eyebrow: "Liên Trà Hoà Thức",
        notFound: "Product experience not found.",
        noMatch: "This experience link does not match a Senova product.",
        products: "View products",
      };

  useEffect(() => {
    if (!hasAccess || !product) return;
    trackEvent({
      eventName: "experience_intro_view",
      productSlug: product.slug,
      batchCode,
      source,
      contentViewed,
      contentVersion,
    });
  }, [batchCode, contentVersion, contentViewed, hasAccess, product, source]);

  if (!product) {
    return (
      <article className={styles.stage}>
        <div className={styles.veil} aria-hidden="true" />
        <div className={styles.container}>
          <section className={styles.card}>
            <p className={styles.eyebrow}>{copy.eyebrow}</p>
            <h1 className={styles.title}>{copy.notFound}</h1>
            <p className={styles.lede}>{copy.noMatch}</p>
            <div className={styles.actions}>
              <Link href="/products" className={styles.primaryBtn}>{copy.products}</Link>
            </div>
          </section>
        </div>
      </article>
    );
  }

  if (!hasAccess) {
    return <QrAccessRequiredGate product={product} mode="experience" />;
  }

  return (
    <PetalPackExperience
      batchCode={batchCode}
      traceCode={traceCode}
      contentVersion={contentVersion}
      contentViewed={contentViewed}
      product={product}
    />
  );
}
