import { useEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { findMockBatchRecord, findMockUnitRecord } from "@features/trace/data/petalPackTraceMock";
import styles from "./PetalPackExperience.module.css";
import { useLanguage } from "@app/providers/LanguageContext";
import { acquireBodyScrollLock } from "@shared/utils/scrollLock";

type TraceabilitySheetProps = {
  batchCode: string;
  traceCode?: string;
  productName?: string;
  isOpen: boolean;
  onClose: () => void;
};

export function TraceabilitySheet({
  batchCode,
  traceCode,
  productName,
  isOpen,
  onClose,
}: TraceabilitySheetProps) {
  const { language } = useLanguage();
  const displayProductName = productName || "Senova Petal Pack";
  const localeTag = language === "vi" ? "vi-VN" : "en-US";
  const targetCode = (traceCode || batchCode).trim().toUpperCase();
  const mockUnit = findMockUnitRecord(targetCode);
  const mockBatch = findMockBatchRecord(mockUnit?.batchCode ?? batchCode);
  const packedLabel = mockBatch?.packagedAt
    ? new Date(mockBatch.packagedAt).toLocaleDateString(localeTag)
    : language === "vi"
      ? "Đang cập nhật"
      : "Updating";
  const retailMarketLabel = language === "vi"
    ? (mockUnit?.retailPointHcm ?? "TP. Hồ Chí Minh (Senova Concierge & Tasting Space)")
    : (mockUnit?.retailPointHcmEn ?? "Ho Chi Minh City (Senova Concierge & Tasting Spaces)");
  const copy = language === "vi"
    ? { info: "Thông tin sản phẩm", title: `Nguồn gốc & lô ${displayProductName}`, close: "Đóng thông tin sản phẩm", line: "Dòng sản phẩm", pack: "Mã tra cứu", packValue: traceCode && traceCode !== batchCode ? traceCode : "QR theo lô · chưa định danh đơn vị", batch: "Mã lô", packed: "Ngày đóng gói", updating: packedLabel, status: "Trạng thái hồ sơ", experimental: mockBatch ? "Đã phê duyệt QA · Neo sổ cái SHA-256" : "Đã xác thực lô · Senova QA", retail: "Khu vực mở bán", retailValue: retailMarketLabel, region: "Vùng nguyên liệu công bố", regionValue: "Trà xanh Lâm Đồng · Búp sen sấy khô An Giang", notice: "Bạn có thể mở hồ sơ truy xuất đầy đủ để kiểm tra trạng thái kích hoạt tem, hành trình lô và bằng chứng dữ liệu bất biến.", details: "Mở trang truy xuất nguồn gốc" }
    : { info: "Product information", title: `${displayProductName} origin & batch`, close: "Close product information", line: "Product line", pack: "Lookup code", packValue: traceCode && traceCode !== batchCode ? traceCode : "Batch-level QR · no unit identifier", batch: "Batch code", packed: "Packed on", updating: packedLabel, status: "Dossier status", experimental: mockBatch ? "QA Approved · SHA-256 Anchored" : "Verified Batch · Senova QA", retail: "Retail distribution", retailValue: retailMarketLabel, region: "Declared ingredient region", regionValue: "Lam Dong green tea · An Giang dried lotus bud", notice: "Open the full traceability record to check seal activation status, batch milestones and immutable data proof.", details: "Open full traceability record" };
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const releaseScrollLock = acquireBodyScrollLock();
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      releaseScrollLock();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className={styles.sheetBackdrop} role="presentation" onMouseDown={onClose}>
      <section
        aria-labelledby="traceability-title"
        aria-modal="true"
        className={styles.sheet}
        role="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.sheetHandle} aria-hidden="true" />
        <header className={styles.sheetHeader}>
          <div>
            <p>{copy.info}</p>
            <h2 id="traceability-title">{copy.title}</h2>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label={copy.close}>
            <X aria-hidden="true" />
          </button>
        </header>

        <dl className={styles.traceList}>
          <div><dt>{copy.line}</dt><dd>{displayProductName}</dd></div>
          <div><dt>{copy.pack}</dt><dd>{copy.packValue}</dd></div>
          <div><dt>{copy.batch}</dt><dd>{batchCode}</dd></div>
          <div><dt>{copy.packed}</dt><dd>{copy.updating}</dd></div>
          <div><dt>{copy.status}</dt><dd>{copy.experimental}</dd></div>
          <div><dt>{copy.region}</dt><dd>{copy.regionValue}</dd></div>
          <div><dt>{copy.retail}</dt><dd>{copy.retailValue}</dd></div>
        </dl>

        <p className={styles.sheetNotice}>
          {copy.notice}
        </p>
        <Link className={styles.sheetLink} href={`/trace/${encodeURIComponent(targetCode)}`} onClick={onClose}>
          {copy.details} <ArrowRight aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
