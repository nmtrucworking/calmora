import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@app/router/RouterContext";
import { useLanguage } from "@app/providers/LanguageContext";
import { trackEvent } from "@shared/analytics/analytics";
import { submitForm } from "@shared/api/submissions";
import styles from "../TracePage/TracePage.module.css";

const COPY = {
  vi: {
    eyebrow: "Senova · Hỗ trợ xác minh mã",
    title: "Gửi yêu cầu đối chiếu sản phẩm",
    lead: "Cung cấp mã công khai và tình trạng bao bì để đội ngũ Senova kiểm tra lịch sử phát hành, lượt quét và niêm phong. Không cần gửi mật khẩu hay vị trí chính xác.",
    codeLabel: "Mã công khai / mã lô trên bao bì",
    issueLabel: "Tình trạng gặp phải",
    issues: [
      ["already-activated", "Mã báo đã được kích hoạt trước khi tôi mở hộp"],
      ["seal-damaged", "Tem niêm phong có dấu hiệu bong hoặc rách"],
      ["invalid-secret", "Mã bí mật dưới tem khó đọc hoặc báo không hợp lệ"],
      ["suspicious-or-recalled", "Trang truy xuất hiển thị cảnh báo bất thường / thu hồi"],
      ["other", "Câu hỏi khác về nguồn gốc lô sản phẩm"],
    ],
    detailLabel: "Mô tả chi tiết (nơi mua, tình trạng tem, ghi chú thêm)",
    nameLabel: "Tên liên hệ",
    emailLabel: "Email nhận phản hồi",
    consent: "Tôi đồng ý để Senova sử dụng thông tin liên hệ này nhằm phản hồi yêu cầu đối chiếu mã.",
    submit: "Gửi yêu cầu kiểm tra",
    submitting: "Đang gửi…",
    backToTrace: "Quay lại hồ sơ truy xuất",
    required: "Vui lòng nhập mã cần kiểm tra, thông tin liên hệ, mô tả và xác nhận đồng ý phản hồi.",
    failed: "Chưa thể gửi yêu cầu lúc này. Vui lòng thử lại sau.",
    sentTitle: "Senova đã tiếp nhận yêu cầu đối chiếu.",
    sentBody: "Đội ngũ kiểm soát chất lượng sẽ kiểm tra nhật ký lô và phản hồi qua email trong 1–2 ngày làm việc.",
    viewProducts: "Xem bộ sản phẩm",
  },
  en: {
    eyebrow: "Senova · Code verification support",
    title: "Request a product verification review",
    lead: "Share the public code and seal condition so the Senova team can review issuance records, scan history and packaging status. Precise location is never required.",
    codeLabel: "Public code / batch code on packaging",
    issueLabel: "Issue encountered",
    issues: [
      ["already-activated", "Code showed as already activated before I opened the box"],
      ["seal-damaged", "Security seal appeared peeled or damaged"],
      ["invalid-secret", "Secret code beneath seal is illegible or rejected"],
      ["suspicious-or-recalled", "Traceability page showed an unusual activity or recall notice"],
      ["other", "Other question about product batch provenance"],
    ],
    detailLabel: "Details (point of purchase, seal condition, notes)",
    nameLabel: "Contact name",
    emailLabel: "Reply email",
    consent: "I consent to Senova using these contact details solely to follow up on this verification request.",
    submit: "Submit verification request",
    submitting: "Submitting…",
    backToTrace: "Back to traceability record",
    required: "Please provide the code, contact details, description and consent.",
    failed: "Could not submit your request right now. Please try again.",
    sentTitle: "Senova has received your verification request.",
    sentBody: "Our quality team will review the batch and unit audit trail and reply by email within 1–2 business days.",
    viewProducts: "View products",
  },
} as const;

export default function TraceSupportPage({ publicCode }: { publicCode: string }) {
  const initialCode = useMemo(() => decodeURIComponent(publicCode).trim().toUpperCase(), [publicCode]);
  return <TraceSupportForm key={initialCode} initialCode={initialCode} />;
}

function TraceSupportForm({ initialCode }: { initialCode: string }) {
  const { language } = useLanguage();
  const ui = COPY[language];
  const [code, setCode] = useState(initialCode);
  const [issue, setIssue] = useState<string>(ui.issues[0][0]);
  const [details, setDetails] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consented, setConsented] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    trackEvent({ eventName: "trace_support_open", batchCode: initialCode || undefined, source: "trace" });
  }, [initialCode]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!code.trim() || !name.trim() || !email.trim() || !details.trim() || !consented) {
      setError(ui.required);
      return;
    }
    setSubmitting(true);
    const normalized = code.trim().toUpperCase();
    const result = await submitForm("contact", {
      name: name.trim(),
      email: email.trim(),
      topic: "product",
      message: `[Trace Support | Code: ${normalized} | Issue: ${issue}] ${details.trim()}`,
    });
    setSubmitting(false);
    if (!result.success) {
      setError(result.error?.message ?? ui.failed);
      return;
    }
    setSubmitted(true);
  }

  return (
    <main className={styles.page}>
      <section className={styles.heroSection}>
        <div className={styles.heroInner}>
          <p className={styles.goldEyebrow}>{ui.eyebrow}</p>
          <h1 className={styles.heroTitle}>{ui.title}</h1>
          <p className={styles.heroLead}>{ui.lead}</p>
        </div>
      </section>
      <div className={styles.shell}>
        <section className={styles.card}>
          {submitted ? (
            <div className={styles.stack} role="status" aria-live="polite">
              <h2>{ui.sentTitle}</h2>
              <p className={styles.noticeBody}>{ui.sentBody}</p>
              <div className={styles.actionsRow}>
                {code ? <Link className={styles.button} href={`/trace/${encodeURIComponent(code.trim().toUpperCase())}`}>{ui.backToTrace}</Link> : null}
                <Link className={styles.buttonSecondary} href="/products">{ui.viewProducts}</Link>
              </div>
            </div>
          ) : (
            <form className={styles.form} onSubmit={(event) => { void handleSubmit(event); }} noValidate>
              <div>
                <label htmlFor="support-code">{ui.codeLabel}</label>
                <input
                  id="support-code"
                  className={`${styles.input} ${styles.codeInput}`}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="support-issue">{ui.issueLabel}</label>
                <select id="support-issue" className={styles.select} value={issue} onChange={(event) => setIssue(event.target.value)}>
                  {ui.issues.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                </select>
              </div>
              <div className={styles.facts} style={{ marginTop: 0 }}>
                <div>
                  <label htmlFor="support-name">{ui.nameLabel}</label>
                  <input id="support-name" className={styles.input} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
                </div>
                <div>
                  <label htmlFor="support-email">{ui.emailLabel}</label>
                  <input id="support-email" type="email" className={styles.input} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
                </div>
              </div>
              <div>
                <label htmlFor="support-details">{ui.detailLabel}</label>
                <textarea id="support-details" className={styles.textarea} value={details} onChange={(event) => setDetails(event.target.value)} required />
              </div>
              <label className={styles.checkboxRow}>
                <input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} required />
                <span>{ui.consent}</span>
              </label>
              {error ? <p className={styles.error} role="alert">{error}</p> : null}
              <div className={styles.actionsRow}>
                <button className={styles.button} type="submit" disabled={submitting}>
                  {submitting ? ui.submitting : ui.submit}
                </button>
                {initialCode ? (
                  <Link className={styles.buttonSecondary} href={`/trace/${encodeURIComponent(initialCode)}`}>
                    {ui.backToTrace}
                  </Link>
                ) : null}
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
