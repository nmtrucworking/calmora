import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, KeyRound, QrCode, ShieldCheck } from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { useLanguage } from "@app/providers/LanguageContext";
import type { SenovaProduct } from "@features/products/data/products";
import { resolvePublicProduct } from "@features/products/utils/resolvePublicProduct";
import { saveTraceCodeAccess } from "@features/qr/services/qrAccessSession";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import styles from "./QrAccessRequiredGate.module.css";

type QrAccessRequiredGateProps = {
  product?: SenovaProduct;
  mode?: "experience" | "trace";
  prefillHintCode?: string;
  customTitle?: string;
  customDescription?: string;
};

export function QrAccessRequiredGate({
  product,
  mode = "experience",
  customTitle,
  customDescription,
}: QrAccessRequiredGateProps) {
  const { language } = useLanguage();
  const { navigate } = useRouter();
  const resolvedProduct = product ? resolvePublicProduct(product, language) : undefined;
  const productName = resolvedProduct?.name ?? product?.name ?? "Senova";
  const productRole = resolvedProduct?.role ?? (language === "vi" ? "Không gian nghi thức" : "Ritual Companion");
  const productImage = resolvedProduct?.image ?? "/assets/products/petal-pack-optimized.jpg";

  const [enteredCode, setEnteredCode] = useState("");
  const [inputError, setInputError] = useState("");

  const exampleCode =
    product?.slug === "gift-set"
      ? "GS-2601-A"
      : product?.slug === "classic"
        ? "CL-2601-A"
        : "PP-2601-A";
  const isTraceMode = mode === "trace";

  const copy = language === "vi"
    ? {
        backToProduct: product ? `Về trang ${productName}` : "Về bộ sưu tập Senova",
        eyebrow: isTraceMode ? "Xác thực truy xuất nguồn gốc" : "Trải nghiệm độc quyền từ mã QR",
        title:
          customTitle ??
          (isTraceMode
            ? "Yêu cầu quét mã QR hoặc nhập mã truy xuất"
            : "Yêu cầu quét mã QR trên bao bì sản phẩm"),
        lead:
          customDescription ??
          (isTraceMode
            ? "Hồ sơ truy xuất nguồn gốc, nhật ký chuỗi cung ứng và bằng chứng dữ liệu SHA-256 chỉ mở khi bạn quét mã QR vật lý trên bao bì hoặc nhập trực tiếp mã định danh hộp/lô trà."
            : `Không gian Liên Trà Hoà Thức chi tiết (6 thức hướng dẫn sử dụng, bộ đếm 3 phút nghe chuyện Việt và hồ sơ lô trà) của ${productName} là đặc quyền kích hoạt qua mã QR hoặc mã định danh trên bao bì sản phẩm.`),
        steps: [
          {
            num: "01",
            title: "Mở hộp & Tìm mã QR",
            desc: "Tìm mã QR hoặc mã định danh in trên thẻ câu chuyện / bao bì hộp trà Senova.",
          },
          {
            num: "02",
            title: "Quét QR hoặc Nhập mã",
            desc: "Quét bằng camera điện thoại hoặc nhập mã vào khung xác thực bên cạnh.",
          },
          {
            num: "03",
            title: isTraceMode ? "Mở hồ sơ truy xuất" : "Liên Trà Hoà Thức",
            desc: isTraceMode
              ? "Đối chiếu vùng nguyên liệu, hành trình lô, chứng từ QA và kích hoạt tem niêm phong."
              : "Thực hành 6 thức thưởng trà, nghe chuyện Việt 3 phút và mở truy xuất lô trà.",
          },
        ],
        sealBadge: "QR Bao bì vật lý",
        manualTitle: "Bạn đang cầm bao bì sản phẩm?",
        manualDesc: "Nhập trực tiếp mã định danh in dưới mã QR trên bao bì để mở khoá ngay:",
        codePlaceholder: `Nhập mã, ví dụ: ${exampleCode}`,
        activateButton: isTraceMode ? "Mở hồ sơ truy xuất nguồn gốc" : "Khởi mở Liên Trà Hoà Thức",
        emptyError: "Vui lòng nhập mã định danh in trên bao bì sản phẩm.",
        securityNote: "Phiên đặc quyền được cấp riêng theo từng mã hộp hoặc mã lô sản phẩm Senova.",
        viewProduct: `Chi tiết ${productName}`,
        traceLookup: "Tra cứu nguồn gốc",
        contact: "Liên hệ Concierge",
      }
    : {
        backToProduct: product ? `Back to ${productName}` : "Back to collection",
        eyebrow: isTraceMode ? "Verified Provenance Access" : "Exclusive QR Experience",
        title:
          customTitle ??
          (isTraceMode
            ? "Scan package QR or enter product code"
            : "Package QR code scan required"),
        lead:
          customDescription ??
          (isTraceMode
            ? "Batch provenance dossiers, supply-chain milestones, and SHA-256 proofs are accessible exclusively by scanning your physical package QR or entering a valid unit/batch code."
            : `The full Liên Trà Hoà Thức companion (6 interactive brewing steps, 3-minute narrated cultural story, and batch provenance) for ${productName} is unlocked via your physical package QR or printed code.`),
        steps: [
          {
            num: "01",
            title: "Unbox & Locate QR",
            desc: "Find the QR seal or code printed on your story card or inner Senova tea wrap.",
          },
          {
            num: "02",
            title: "Scan or Enter Code",
            desc: "Scan with your phone camera or enter the code in the verification panel.",
          },
          {
            num: "03",
            title: isTraceMode ? "Provenance Dossier" : "Liên Trà Hoà Thức",
            desc: isTraceMode
              ? "Inspect terroir origins, batch milestones, QA records, and one-time seal status."
              : "Experience all six movements, 3-minute narrated steep, and batch dossier.",
          },
        ],
        sealBadge: "Physical QR Seal",
        manualTitle: "Holding your product package?",
        manualDesc: "Enter the identifier printed beneath the QR code to unlock immediately:",
        codePlaceholder: `Enter code, e.g. ${exampleCode}`,
        activateButton: isTraceMode ? "Unlock provenance dossier" : "Unlock Liên Trà Hoà Thức",
        emptyError: "Please enter the identifier printed on your product packaging.",
        securityNote: "Access sessions are issued per verified Senova unit seal or batch identifier.",
        viewProduct: `Explore ${productName}`,
        traceLookup: "Provenance lookup",
        contact: "Concierge support",
      };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = enteredCode.trim().toUpperCase();
    if (!cleanCode) {
      setInputError(copy.emptyError);
      return;
    }
    setInputError("");
    saveTraceCodeAccess(cleanCode);
    if (isTraceMode) {
      navigate(`/trace/${encodeURIComponent(cleanCode)}`);
      return;
    }
    navigate(`/q/${encodeURIComponent(cleanCode)}?intent=experience`);
  };

  return (
    <article className={styles.gate}>
      <div className={styles.backdropMedia} aria-hidden="true">
        <img src={publicImageUrl(productImage)} alt="" />
      </div>
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.shell}>
        <section className={styles.narrative}>
          <Link
            href={product ? `/products/${product.slug}` : "/products"}
            className={styles.backLink}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{copy.backToProduct}</span>
          </Link>

          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrowRule} aria-hidden="true" />
            <p className={styles.eyebrow}>{copy.eyebrow}</p>
          </div>

          <h1 className={styles.title}>{copy.title}</h1>
          <p className={styles.lead}>{copy.lead}</p>

          <div className={styles.protocolGrid} aria-label={copy.eyebrow}>
            {copy.steps.map((step) => (
              <div key={step.num} className={styles.protocolStep}>
                <span className={styles.protocolNumber}>{step.num}</span>
                <strong className={styles.protocolTitle}>{step.title}</strong>
                <p className={styles.protocolDesc}>{step.desc}</p>
              </div>
            ))}
          </div>

          <nav className={styles.secondaryNav} aria-label="Senova navigation">
            {product ? (
              <Link href={`/products/${product.slug}`} className={styles.secondaryLink}>
                <span>{copy.viewProduct}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            ) : null}
            <Link href="/trace" className={styles.secondaryLink}>
              <span>{copy.traceLookup}</span>
            </Link>
            <Link href="/contact" className={styles.secondaryLink}>
              <span>{copy.contact}</span>
            </Link>
          </nav>
        </section>

        <aside className={styles.dossierCard}>
          <div className={styles.visualHeader}>
            <img
              src={publicImageUrl(productImage)}
              alt={resolvedProduct?.heroAlt ?? productName}
              loading="eager"
            />
            <div className={styles.visualOverlay}>
              <div className={styles.visualTopBar}>
                <span className={styles.roleTag}>SENOVA · {productRole}</span>
                <span className={styles.sealBadge}>
                  <QrCode size={12} aria-hidden="true" />
                  <span>{copy.sealBadge}</span>
                </span>
              </div>
              <p className={styles.visualProductTitle}>{productName}</p>
            </div>
          </div>

          <div className={styles.formBody}>
            <div className={styles.manualHeader}>
              <KeyRound size={14} aria-hidden="true" />
              <span>{copy.manualTitle}</span>
            </div>
            <p className={styles.manualDesc}>{copy.manualDesc}</p>

            <form onSubmit={handleManualSubmit} className={styles.form}>
              <input
                type="text"
                value={enteredCode}
                onChange={(e) => {
                  setEnteredCode(e.target.value);
                  if (inputError) setInputError("");
                }}
                placeholder={copy.codePlaceholder}
                className={styles.codeInput}
                aria-label={copy.manualTitle}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.submitButton}>
                <span>{copy.activateButton}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </form>

            {inputError ? (
              <p className={styles.errorText} role="alert">
                {inputError}
              </p>
            ) : null}

            <p className={styles.securityNote}>
              <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-accent-gold" />
              <span>{copy.securityNote}</span>
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}
