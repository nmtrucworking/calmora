import { useEffect, useState } from "react";
import { ArrowRight, QrCode } from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { normalizeQrCode } from "@features/qr/services/qrRegistry";
import { createQrAccessTicket, saveQrAccessGrant } from "@features/qr/services/qrAccessSession";
import type { QrResolveResult } from "@features/qr/types/qr";
import { resolveQr, trackQrScan } from "@shared/api/qr";
import { trackEvent } from "@shared/analytics/analytics";
import { useLanguage, type Language } from "@app/providers/LanguageContext";
import styles from "../ExperiencePage/ExperiencePage.module.css";

type QrRedirectPageProps = {
  code: string;
};

function getStatusCopy(result: QrResolveResult, language: Language) {
  if (language === "en") {
    if (result.status === "expired") return { title: "This QR code has expired.", body: `Code ${result.code} belongs to a batch or campaign that is no longer active. You can still explore Senova creations or contact concierge for support.` };
    if (result.status === "revoked") return { title: "This QR code has been revoked.", body: `Code ${result.code} is no longer available for a public experience. Please contact Senova if this code appears on a product you hold.` };
    if (result.status === "paused") return { title: "This QR code is temporarily paused.", body: `Code ${result.code} is not redirecting automatically at this time. You can still view the collection or contact Senova for support.` };
    return { title: "This QR code is not recognized.", body: `Code ${result.code || "unknown"} does not match an active Senova unit or batch identifier.` };
  }
  if (result.status === "expired") {
    return {
      title: "Mã QR đã hết hạn.",
      body: `Mã ${result.code} thuộc một lô hoặc chiến dịch không còn mở. Bạn vẫn có thể khám phá bộ sưu tập hoặc liên hệ Senova để được hỗ trợ.`,
    };
  }
  if (result.status === "revoked") {
    return {
      title: "Mã QR đã được thu hồi.",
      body: `Mã ${result.code} không còn được dùng cho trải nghiệm công khai. Vui lòng liên hệ Senova nếu bạn đang cầm sản phẩm có mã này.`,
    };
  }
  if (result.status === "paused") {
    return {
      title: "Mã QR đang tạm ngưng hoạt động.",
      body: `Mã ${result.code} chưa chuyển hướng tự động trong giai đoạn này. Bạn vẫn có thể xem bộ sản phẩm hoặc liên hệ Senova để được hỗ trợ.`,
    };
  }
  return {
    title: "Mã định danh chưa được nhận diện.",
    body: `Mã ${result.code || "không xác định"} không khớp với mã hộp hoặc mã lô đang hoạt động trong hệ thống Senova.`,
  };
}

function buildRitualRedirectTarget(resolvedResult: QrResolveResult, ticket: string): string {
  if (resolvedResult.redirectUrl) {
    const hasTicket = resolvedResult.redirectUrl.includes("ticket=");
    const hasCode = resolvedResult.redirectUrl.includes("code=");
    let url = resolvedResult.redirectUrl;
    if (!hasCode && resolvedResult.code) {
      url += `${url.includes("?") ? "&" : "?"}code=${encodeURIComponent(resolvedResult.code)}`;
    }
    if (!hasTicket && ticket) {
      url += `${url.includes("?") ? "&" : "?"}ticket=${encodeURIComponent(ticket)}`;
    }
    return url;
  }

  const slug = resolvedResult.productSlug || "petal-pack";
  const destination = resolvedResult.destination?.startsWith("/experience/")
    ? resolvedResult.destination
    : `/experience/${slug}`;
  const batch = resolvedResult.batchCode || resolvedResult.code;
  const query = new URLSearchParams({
    batch,
    code: resolvedResult.code,
    source: "qr",
    content: resolvedResult.contentViewed || `${slug}-scan`,
    version: resolvedResult.contentVersion || "v1",
    ticket,
  });
  return `${destination}?${query.toString()}`;
}

export default function QrRedirectPage({ code }: QrRedirectPageProps) {
  const { language } = useLanguage();
  const { navigate, search } = useRouter();
  const normalizedCode = normalizeQrCode(code);
  const intent = new URLSearchParams(search).get("intent");
  const [result, setResult] = useState<QrResolveResult | null>(null);

  useEffect(() => {
    let isCurrent = true;
    let timer = 0;

    void resolveQr(normalizedCode).then((resolvedResult) => {
      if (!isCurrent) return;

      setResult(resolvedResult);

      if (resolvedResult.status === "unknown") {
        trackEvent({
          eventName: "qr_invalid",
          source: "qr",
          contentViewed: "unknown",
        });
        return;
      }

      if (resolvedResult.status !== "active") {
        trackEvent({
          eventName: "qr_inactive",
          productSlug: resolvedResult.productSlug,
          batchCode: resolvedResult.batchCode,
          source: "qr",
          contentViewed: resolvedResult.contentViewed,
          status: resolvedResult.status,
        });
        return;
      }

      const productSlug = resolvedResult.productSlug || "petal-pack";
      const batchCode = resolvedResult.batchCode || resolvedResult.code;
      const ticket =
        resolvedResult.ticket ||
        createQrAccessTicket(resolvedResult.code, productSlug, batchCode);

      saveQrAccessGrant({
        code: resolvedResult.code,
        productSlug,
        batchCode,
        grantedAt: Date.now(),
        expiresAt: Date.now() + 4 * 60 * 60 * 1000,
        ticket,
      });

      trackEvent({
        eventName: "qr_scan",
        productSlug: resolvedResult.productSlug,
        batchCode: resolvedResult.batchCode,
        source: "qr",
        contentViewed: resolvedResult.contentViewed,
        contentVersion: resolvedResult.contentVersion,
      });
      trackQrScan(resolvedResult.code, {
        source: "qr",
        path: `/q/${resolvedResult.code}`,
        referrer: document.referrer || undefined,
      });

      timer = window.setTimeout(() => {
        const traceTarget =
          resolvedResult.traceUrl || `/trace/${encodeURIComponent(resolvedResult.code)}`;
        const ritualTarget = buildRitualRedirectTarget(resolvedResult, ticket);
        const target = intent === "trace" ? traceTarget : ritualTarget;

        trackEvent({
          eventName: "qr_redirect_success",
          productSlug: resolvedResult.productSlug,
          batchCode: resolvedResult.batchCode,
          source: "qr",
          contentViewed: resolvedResult.contentViewed,
          contentVersion: resolvedResult.contentVersion,
          destination: target,
        });
        navigate(target);
      }, 280);
    });

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [intent, navigate, normalizedCode]);

  if (!result) {
    return (
      <article className={styles.stage}>
        <div className={styles.veil} aria-hidden="true" />
        <div className={styles.container}>
          <section className={styles.card}>
            <p className={styles.eyebrow}>SENOVA · QR SEAL</p>
            <h1 className={styles.title}>
              {language === "vi" ? "Đang xác thực mã định danh…" : "Verifying package identifier…"}
            </h1>
            <p className={styles.lede}>
              {language === "vi"
                ? `Mã ${normalizedCode || "không xác định"} đang được đối chiếu để khởi mở Liên Trà Hoà Thức và hồ sơ lô trà.`
                : `Code ${normalizedCode || "unknown"} is being verified to unlock Liên Trà Hoà Thức and batch provenance.`}
            </p>
          </section>
        </div>
      </article>
    );
  }

  if (result.status !== "active") {
    const statusCopy = getStatusCopy(result, language);
    return (
      <article className={styles.stage}>
        <div className={styles.veil} aria-hidden="true" />
        <div className={styles.container}>
          <section className={styles.card}>
            <QrCode size={26} aria-hidden="true" className="mb-3 text-accent-gold" />
            <p className={styles.eyebrow}>SENOVA · QR SEAL</p>
            <h1 className={styles.title}>{statusCopy.title}</h1>
            <p className={styles.lede}>{statusCopy.body}</p>
            <div className={styles.actions}>
              <Link href="/products" className={styles.primaryBtn}>
                <span>{language === "vi" ? "Khám phá bộ sản phẩm" : "Explore collection"}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link href="/trace" className={styles.secondaryBtn}>
                <span>{language === "vi" ? "Nhập lại mã khác" : "Try another code"}</span>
              </Link>
              <Link href="/contact" className={styles.ghostBtn}>
                {language === "vi" ? "Liên hệ hỗ trợ" : "Contact support"}
              </Link>
            </div>
          </section>
        </div>
      </article>
    );
  }

  return (
    <article className={styles.stage}>
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.container}>
        <section className={styles.card}>
          <p className={styles.eyebrow}>SENOVA · LIÊN TRÀ HOÀ THỨC</p>
          <h1 className={styles.title}>
            {intent === "trace"
              ? language === "vi"
                ? "Đang mở hồ sơ truy xuất nguồn gốc…"
                : "Opening provenance dossier…"
              : language === "vi"
                ? "Đang khởi mở Liên Trà Hoà Thức…"
                : "Unlocking Liên Trà Hoà Thức…"}
          </h1>
          <p className={styles.lede}>
            {language === "vi"
              ? `Đã xác thực mã ${result.code} (Lô ${result.batchCode ?? result.code}). Đang chuyển vào không gian đặc quyền.`
              : `Verified identifier ${result.code} (Batch ${result.batchCode ?? result.code}). Entering your private session.`}
          </p>
        </section>
      </div>
    </article>
  );
}
