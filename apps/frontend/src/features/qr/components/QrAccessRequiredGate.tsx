import { useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, QrCode } from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { useLanguage } from "@app/providers/LanguageContext";
import type { SenovaProduct } from "@features/products/data/products";
import { getLocalizedProduct } from "@features/content/i18n";
import { systemStyles as styles } from "@shared/styles/systemPageClasses";

type QrAccessRequiredGateProps = {
  product?: SenovaProduct;
  customTitle?: string;
  customDescription?: string;
};

export function QrAccessRequiredGate({
  product,
  customTitle,
  customDescription,
}: QrAccessRequiredGateProps) {
  const { language } = useLanguage();
  const { navigate } = useRouter();
  const localizedProduct = product ? getLocalizedProduct(product, language) : undefined;
  const productName = localizedProduct?.name ?? product?.name ?? "Senova";

  const [enteredCode, setEnteredCode] = useState("");
  const [inputError, setInputError] = useState("");

  const copy = language === "vi"
    ? {
        eyebrow: "Trải nghiệm độc quyền từ mã QR",
        title: customTitle ?? "Yêu cầu quét mã QR trên bao bì sản phẩm",
        lead: customDescription ?? `Hành trình Liên Trà Hoà Thức và câu chuyện văn hóa của ${productName} được kích hoạt ngay khi mở hộp thông qua mã QR trên bao bì vật lý. Web sẽ đồng hành dẫn dắt từng thức pha, bấm giờ 3 phút nghe chuyện Việt và mở hồ sơ truy xuất lô trà.`,
        instructionsTitle: "Cách khởi mở Liên Trà Hoà Thức ngay khi mở hộp",
        step1: "Mở hộp & Tìm mã QR",
        step1Desc: "Ngay khi mở hộp, tìm mã QR in trên thẻ câu chuyện hoặc bao bì sản phẩm Senova.",
        step2: "Quét trước khi pha",
        step2Desc: "Dùng camera điện thoại quét mã ngay từ đầu để web dẫn dắt từng thức thao tác.",
        step3: "Thực hành Liên Trà Hoà Thức",
        step3Desc: "Hệ thống nhận diện lô trà, mở 6 thức thưởng trà, bộ đếm 3 phút nghe chuyện và truy xuất.",
        manualTitle: "Bạn đang cầm bao bì sản phẩm?",
        manualDesc: "Nếu máy ảnh không tự nhận diện, bạn có thể nhập trực tiếp mã in dưới mã QR:",
        codePlaceholder: "Nhập mã, ví dụ: PP-2601-A",
        activateButton: "Khởi mở Liên Trà Hoà Thức",
        emptyError: "Vui lòng nhập mã in trên bao bì sản phẩm.",
        viewProduct: `Xem chi tiết ${productName}`,
        catalog: "Khám phá bộ sản phẩm",
        contact: "Liên hệ hỗ trợ",
      }
    : {
        eyebrow: "Exclusive QR Experience",
        title: customTitle ?? "Package QR code scan required",
        lead: customDescription ?? `The Liên Trà Hoà Thức (Lotus–Tea Harmony Ritual) and cultural story for ${productName} are activated right upon unboxing via the physical QR code—guiding each gesture, timing the 3-minute narrated steep, and unlocking batch provenance.`,
        instructionsTitle: "How to begin Liên Trà Hoà Thức upon unboxing",
        step1: "Unbox & Find QR",
        step1Desc: "Right upon opening the box, locate the QR code on the story card or inner wrap.",
        step2: "Scan before brewing",
        step2Desc: "Scan with your phone camera at the start so the web guides every movement.",
        step3: "Enter Liên Trà Hoà Thức",
        step3Desc: "The system verifies your batch and launches the 6-movement ritual, 3-minute story timer, and provenance.",
        manualTitle: "Holding your product package?",
        manualDesc: "If camera scanning is not convenient, enter the code printed below the QR:",
        codePlaceholder: "Enter code, e.g. PP-2601-A",
        activateButton: "Unlock Liên Trà Hoà Thức",
        emptyError: "Please enter the code printed on your product packaging.",
        viewProduct: `View ${productName}`,
        catalog: "Explore catalog",
        contact: "Contact support",
      };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = enteredCode.trim().toUpperCase();
    if (!cleanCode) {
      setInputError(copy.emptyError);
      return;
    }
    setInputError("");
    navigate(`/q/${encodeURIComponent(cleanCode)}`);
  };

  return (
    <article className="mx-auto my-12 max-w-[48rem] px-4">
      <section className={`${styles.qrPanel} border border-border bg-[var(--surface-paper)] shadow-lg`}>
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(138,104,37,0.12)] text-accent-strong">
          <QrCode className="h-8 w-8 text-accent-strong" aria-hidden="true" />
        </div>

        <p className={styles.eyebrow}>{copy.eyebrow}</p>
        <h1 className="max-w-[24ch] font-display text-[clamp(1.5rem,3vw,2.2rem)] font-[450] leading-[1.2] text-text">
          {copy.title}
        </h1>
        <p className="max-w-[36rem] leading-[1.75] text-text-muted">{copy.lead}</p>

        {/* 3 Step Guide */}
        <div className="mt-4 grid w-full grid-cols-3 gap-3 text-left max-[640px]:grid-cols-1">
          <div className="rounded-lg border border-border bg-[var(--surface)] p-3.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-strong/15 text-[0.75rem] font-bold text-accent-strong">1</span>
            <strong className="mt-2 block text-[0.88rem] font-semibold text-text">{copy.step1}</strong>
            <p className="mt-1 mb-0 text-[0.8rem] leading-[1.5] text-text-muted">{copy.step1Desc}</p>
          </div>
          <div className="rounded-lg border border-border bg-[var(--surface)] p-3.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-strong/15 text-[0.75rem] font-bold text-accent-strong">2</span>
            <strong className="mt-2 block text-[0.88rem] font-semibold text-text">{copy.step2}</strong>
            <p className="mt-1 mb-0 text-[0.8rem] leading-[1.5] text-text-muted">{copy.step2Desc}</p>
          </div>
          <div className="rounded-lg border border-border bg-[var(--surface)] p-3.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-strong/15 text-[0.75rem] font-bold text-accent-strong">3</span>
            <strong className="mt-2 block text-[0.88rem] font-semibold text-text">{copy.step3}</strong>
            <p className="mt-1 mb-0 text-[0.8rem] leading-[1.5] text-text-muted">{copy.step3Desc}</p>
          </div>
        </div>

        {/* Manual code entry option */}
        <div className="mt-4 w-full rounded-lg border border-accent-strong/30 bg-[rgba(138,104,37,0.04)] p-5 text-left">
          <div className="flex items-center gap-2 text-accent-strong">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span className="text-[0.78rem] font-bold uppercase tracking-[0.14em]">{copy.manualTitle}</span>
          </div>
          <p className="mt-1 text-[0.85rem] leading-[1.6] text-text-muted">{copy.manualDesc}</p>
          <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2 max-[540px]:flex-col">
            <input
              type="text"
              value={enteredCode}
              onChange={(e) => {
                setEnteredCode(e.target.value);
                if (inputError) setInputError("");
              }}
              placeholder={copy.codePlaceholder}
              className="min-w-0 flex-1 rounded-md border border-border bg-[var(--surface)] px-3 py-2 text-[0.88rem] text-text uppercase placeholder:normal-case focus:border-accent-strong focus:outline-none"
              aria-label={copy.manualTitle}
            />
            <button
              type="submit"
              className={styles.primaryButton}
            >
              {copy.activateButton}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
          {inputError ? (
            <p className="mt-2 text-[0.8rem] text-red-600 dark:text-red-400">{inputError}</p>
          ) : null}
        </div>

        {/* Secondary Actions */}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {product ? (
            <Link href={`/products/${product.slug}`} className={styles.secondaryButton}>
              {copy.viewProduct}
            </Link>
          ) : null}
          <Link href="/products" className={styles.secondaryButton}>
            {copy.catalog}
          </Link>
          <Link href="/contact" className={styles.secondaryButton}>
            {copy.contact}
          </Link>
        </div>
      </section>
    </article>
  );
}
