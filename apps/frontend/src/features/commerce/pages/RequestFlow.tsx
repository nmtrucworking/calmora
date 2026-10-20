import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, CheckCircle2, Mail, MessageSquare, Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { useInquiryBag, type InquiryBagItem } from "@app/providers/InquiryBagContext";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { getLocalizedProduct } from "@features/content/i18n";
import type { SenovaProduct } from "@features/products/data/products";
import { submitForm } from "@shared/api/submissions";
import { acceptRequestQuote, fetchRequestStatus, getRequestReceipt, saveRequestReceipt, type RequestStatus } from "@shared/api/requestStatus";
import { publicImageUrl } from "@shared/utils/publicImageUrl";

const shell = "mx-auto grid w-full max-w-[960px] gap-6 px-4 py-8 sm:px-6 lg:py-10";
const eyebrow = "text-[0.62rem] font-[700] uppercase tracking-[0.22em] text-accent-strong";
const heading = "font-display text-[clamp(1.4rem,2.5vw,2.1rem)] font-[400] leading-[1.18] text-primary-strong";
const card = "border border-border bg-surface-strong p-4 sm:p-5";
const button = "inline-flex min-h-9 items-center justify-center gap-2 bg-primary px-4 py-2 text-[0.72rem] font-[650] uppercase tracking-[0.12em] text-on-primary transition-opacity hover:opacity-85 disabled:cursor-wait disabled:opacity-60";
const field = "min-h-9 w-full border border-border bg-surface px-3 py-1.5 text-[0.82rem] text-text outline-none focus:border-primary";

const VIETNAM_PROVINCES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Thừa Thiên Huế",
  "An Giang",
  "Bà Rịa - Vũng Tàu",
  "Bắc Giang",
  "Bắc Kạn",
  "Bạc Liêu",
  "Bắc Ninh",
  "Bến Tre",
  "Bình Định",
  "Bình Dương",
  "Bình Phước",
  "Bình Thuận",
  "Cà Mau",
  "Cao Bằng",
  "Đắk Lắk",
  "Đắk Nông",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Giang",
  "Hà Nam",
  "Hà Tĩnh",
  "Hải Dương",
  "Hậu Giang",
  "Hòa Bình",
  "Hưng Yên",
  "Khánh Hòa",
  "Kiên Giang",
  "Kon Tum",
  "Lai Châu",
  "Lâm Đồng",
  "Lạng Sơn",
  "Lào Cai",
  "Long An",
  "Nam Định",
  "Nghệ An",
  "Ninh Bình",
  "Ninh Thuận",
  "Phú Thọ",
  "Phú Yên",
  "Quảng Bình",
  "Quảng Nam",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sóc Trăng",
  "Sơn La",
  "Tây Ninh",
  "Thái Bình",
  "Thái Nguyên",
  "Thanh Hóa",
  "Tiền Giang",
  "Trà Vinh",
  "Tuyên Quang",
  "Vĩnh Long",
  "Vĩnh Phúc",
  "Yên Bái",
];

function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/\s+/g, "");
  return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(cleaned);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function tr(language: "vi" | "en", vi: string, en: string) {
  return language === "vi" ? vi : en;
}

function findVariant(product: SenovaProduct, variantId?: string) {
  return product.variants.find((variant) => variant.id === variantId) ?? product.variants[0];
}

function quantityBounds(product: SenovaProduct, variantId?: string) {
  const variant = findVariant(product, variantId);
  return {
    min: Math.max(product.commerce?.minimumQuantity ?? 1, variant?.minimumQuantity ?? 1),
    max: Math.min(product.commerce?.maximumQuantity ?? 1000, variant?.maximumQuantity ?? 1000),
  };
}

function RequestLine({ item, editable = false }: { item: InquiryBagItem; editable?: boolean }) {
  const { language } = useLanguage();
  const { products } = useProductCatalog();
  const { updateLine, removeLine } = useInquiryBag();
  const product = products.find((value) => value.slug === item.productId);
  if (!product) return null;
  const localized = getLocalizedProduct(product, language);
  const variant = findVariant(product, item.variantId);
  const localizedVariant = localized.variants.find((value) => value.id === variant?.id);
  const bounds = quantityBounds(product, item.variantId);
  const available = product.status === "active" && variant?.available !== false &&
    ["PRE_ORDER", "EARLY_ACCESS", "AVAILABLE"].includes(product.commerce?.status ?? "PRE_ORDER");

  return (
    <article className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3 border-b border-border py-4 last:border-b-0 sm:grid-cols-[5rem_minmax(0,1fr)_auto]">
      <img src={publicImageUrl(product.image)} alt={localized.heroAlt} className="h-16 w-16 object-contain sm:h-20 sm:w-20" />
      <div className="grid content-center gap-1">
        <Link href={`/products/${product.slug}`} className="font-display text-[1.15rem] text-primary-strong no-underline">{localized.name}</Link>
        <span className="text-sm text-text-muted">{localizedVariant?.label ?? variant?.label}</span>
        <span className="text-xs text-text-soft">{localized.priceLabel}</span>
        {!available ? <span className="text-xs font-bold text-accent-strong">{tr(language, "Tạm ngừng nhận yêu cầu", "Requests paused")}</span> : null}
      </div>
      <div className="col-start-2 flex items-center gap-3 sm:col-start-3 sm:justify-end">
        {editable ? (
          <>
            <button type="button" aria-label={tr(language, "Giảm số lượng", "Decrease quantity")} className="grid h-9 w-9 place-items-center border border-border-strong disabled:opacity-40" disabled={item.quantity <= bounds.min} onClick={() => updateLine(item.productId, item.variantId, { quantity: item.quantity - 1 })}><Minus size={15} /></button>
            <span className="min-w-6 text-center font-bold tabular-nums">{item.quantity}</span>
            <button type="button" aria-label={tr(language, "Tăng số lượng", "Increase quantity")} className="grid h-9 w-9 place-items-center border border-border-strong disabled:opacity-40" disabled={item.quantity >= bounds.max} onClick={() => updateLine(item.productId, item.variantId, { quantity: item.quantity + 1 })}><Plus size={15} /></button>
            <button type="button" aria-label={tr(language, "Xóa sản phẩm", "Remove item")} className="ml-2 text-accent-strong" onClick={() => removeLine(item.productId, item.variantId)}><Trash2 size={18} /></button>
          </>
        ) : <span className="text-sm font-bold tabular-nums">× {item.quantity}</span>}
      </div>
    </article>
  );
}

export function RequestBagPage() {
  const { language } = useLanguage();
  const { items, itemCount } = useInquiryBag();
  return (
    <div className={shell}>
      <header className="grid gap-3 border-b border-border-strong pb-6">
        <span className={eyebrow}>{tr(language, "Senova · Danh sách chọn", "Senova · Selection")}</span>
        <h1 className={heading}>{tr(language, "Món quà bắt đầu từ lựa chọn.", "A gift begins with a choice.")}</h1>
        <p className="max-w-2xl leading-7 text-text-muted">{tr(language, "Chọn cấu hình và số lượng. Senova sẽ xác nhận giá, thời gian chuẩn bị và phí giao hàng trước khi bạn quyết định thanh toán.", "Choose configurations and quantities. Senova confirms the price, preparation time and delivery fee before payment is due.")}</p>
      </header>
      {items.length ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <section className={card} aria-label={tr(language, "Sản phẩm đã chọn", "Selected products")}>
            {items.map((item) => <RequestLine key={`${item.productId}:${item.variantId}`} item={item} editable />)}
          </section>
          <aside className={`${card} grid gap-5 lg:sticky lg:top-28`}>
            <ShoppingBag className="text-primary" size={22} />
            <p className="m-0 font-display text-[1.35rem] text-primary-strong">{itemCount} {tr(language, "sản phẩm", "items")}</p>
            <p className="m-0 text-sm leading-6 text-text-muted">{tr(language, "Chưa có khoản thanh toán ở bước này. Báo giá được xác nhận riêng cho từng yêu cầu.", "No payment is collected here. Each request receives a confirmed quote.")}</p>
            <Link href="/order-request" className={button}>{tr(language, "Tiếp tục gửi yêu cầu", "Continue request")} <ArrowRight size={16} /></Link>
          </aside>
        </div>
      ) : (
        <section className={`${card} grid justify-items-start gap-5`}>
          <ShoppingBag className="text-primary" size={24} />
          <h2 className="m-0 font-display text-[1.5rem] text-primary-strong">{tr(language, "Danh sách đang trống", "Your selection is empty")}</h2>
          <Link href="/products" className={button}>{tr(language, "Khám phá sản phẩm", "Explore products")}</Link>
        </section>
      )}
    </div>
  );
}

export function RequestCheckoutPage() {
  const { language } = useLanguage();
  const { products, isLoading, error: catalogError } = useProductCatalog();
  const { items, clearBag } = useInquiryBag();
  const { navigate, search } = useRouter();
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const invalidItems = items.filter((item) => {
    const product = products.find((value) => value.slug === item.productId);
    const variant = product && findVariant(product, item.variantId);
    if (!product || !variant || product.status !== "active" || variant.available === false) return true;
    if (!["PRE_ORDER", "EARLY_ACCESS", "AVAILABLE"].includes(product.commerce?.status ?? "PRE_ORDER")) return true;
    const bounds = quantityBounds(product, item.variantId);
    return item.quantity < bounds.min || item.quantity > bounds.max;
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!items.length || invalidItems.length || catalogError) {
      setError(tr(language, "Vui lòng kiểm tra lại sản phẩm trong danh sách.", "Please review your selected products."));
      return;
    }
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const zalo = String(form.get("zalo") ?? "").trim() || phone;
    const recipientPhone = String(form.get("recipientPhone") ?? "").trim();
    const province = String(form.get("province") ?? "").trim();
    const district = String(form.get("district") ?? "").trim();
    const ward = String(form.get("ward") ?? "").trim();
    const street = String(form.get("street") ?? "").trim();

    // Validation constraints
    if (name.length < 2) {
      setError(tr(language, "Họ và tên phải có ít nhất 2 ký tự.", "Full name must be at least 2 characters."));
      return;
    }
    if (!isValidPhone(phone)) {
      setError(tr(language, "Số điện thoại không hợp lệ (Vui lòng nhập 10 chữ số, ví dụ: 0901234567).", "Invalid phone number (e.g. 0901234567)."));
      return;
    }
    if (!isValidEmail(email)) {
      setError(tr(language, "Địa chỉ email không hợp lệ.", "Please provide a valid email address."));
      return;
    }
    if (recipientPhone && !isValidPhone(recipientPhone)) {
      setError(tr(language, "Số điện thoại người nhận không hợp lệ.", "Invalid recipient phone number."));
      return;
    }
    if (!province || !district || !ward || street.length < 3) {
      setError(tr(language, "Vui lòng điền đầy đủ thông tin địa chỉ giao hàng.", "Please complete all delivery address fields."));
      return;
    }

    const payload = {
      schemaVersion: 2,
      name,
      email,
      phone,
      zalo,
      policyConsent: form.get("policyConsent") === "yes",
      deliveryMethod: "SHIP",
      shippingAddress: {
        recipientName: String(form.get("recipientName") ?? "").trim() || name,
        recipientPhone: recipientPhone || phone,
        province,
        district,
        ward,
        street,
        country: "VN",
      },
      deliveryPreference: String(form.get("deliveryPreference") ?? "").trim(),
      giftMessage: String(form.get("giftMessage") ?? "").trim(),
      notes: String(form.get("notes") ?? "").trim(),
      paymentPreference: String(form.get("paymentPreference") ?? "BANK_TRANSFER_AFTER_CONFIRMATION"),
      items: items.map((item) => ({ productId: item.productId, variantId: item.variantId, quantity: item.quantity })),
    };
    if (!payload.policyConsent) return;
    const signature = JSON.stringify(payload);
    if (!attempt.current || attempt.current.signature !== signature) attempt.current = { signature, key: `senova-preorder-${crypto.randomUUID()}` };
    setError("");
    setSubmitting(true);
    const result = await submitForm("pre-order", payload, attempt.current.key);
    setSubmitting(false);
    if (!result.success || !result.data?.id || !result.data.receiptToken) {
      setError(result.error?.message ?? tr(language, "Chưa thể gửi yêu cầu. Vui lòng thử lại.", "Unable to send your request. Please retry."));
      return;
    }
    saveRequestReceipt(result.data.id, result.data.receiptToken);
    clearBag();
    navigate(`/order-request/success?request=${encodeURIComponent(result.data.id)}&email=${encodeURIComponent(email)}&phone=${encodeURIComponent(phone)}`);
  }

  if (!isLoading && !items.length) {
    const requestedProduct = new URLSearchParams(search).get("product");
    const productHref = products.some((value) => value.slug === requestedProduct)
      ? `/products/${encodeURIComponent(requestedProduct ?? "")}` : "/products";
    return (
      <div className={`${shell} max-w-[680px]`}>
        <section className={`${card} grid justify-items-start gap-3.5 py-8`}>
          <span className={eyebrow}>{tr(language, "Senova · Đặt trước", "Senova · Preorder")}</span>
          <h1 className={heading}>{tr(language, "Danh sách chọn của Quý khách đang trống.", "Your selection bag is empty.")}</h1>
          <p className="m-0 max-w-xl text-[0.82rem] leading-relaxed text-text-muted">
            {tr(
              language,
              "Để trải nghiệm dịch vụ Concierge và đặt trước các tạo tác trà sen thủ công, kính mời Quý khách thưởng ngoạn bộ sưu tập và chọn cấu hình phù hợp.",
              "To experience Senova Concierge care and preorder handcrafted lotus tea, please browse our collection and select your preferred configuration first.",
            )}
          </p>
          <Link href={productHref} className={button}>
            {tr(language, "Khám phá bộ sưu tập Senova", "Explore Senova collection")} <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className={shell}>
      <header className="grid gap-2 border-b border-border pb-5">
        <span className={eyebrow}>{tr(language, "Senova · Yêu cầu đặt trước", "Senova · Preorder request")}</span>
        <h1 className={heading}>{tr(language, "Thông tin đặt trước & Chăm sóc Concierge.", "Preorder details & Concierge care.")}</h1>
        <p className="max-w-2xl text-[0.84rem] leading-relaxed text-text-muted">
          {tr(
            language,
            "Quý khách gửi lựa chọn. Đội ngũ Senova xác nhận giá độc bản, kiểm tra khả dụng và lịch giao hàng trước khi Quý khách chuyển khoản hoặc thanh toán.",
            "Send your selection. The Senova Concierge confirms bespoke pricing, availability, and delivery schedule before payment is finalized.",
          )}
        </p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <form className={`${card} grid gap-4`} onSubmit={(event) => { void handleSubmit(event); }}>
          <div className="grid gap-1">
            <span className={eyebrow}>01 / {tr(language, "Liên hệ", "Contact")}</span>
            <h2 className="m-0 font-display text-[1.18rem] text-primary-strong">{tr(language, "Thông tin người đặt", "Your details")}</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Họ và tên *", "Full name *")}
              <input className={field} name="name" autoComplete="name" required maxLength={120} placeholder={tr(language, "Ví dụ: Nguyễn Minh Trúc", "e.g. John Doe")} />
            </label>
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Số điện thoại *", "Phone *")}
              <input className={field} name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="0901234567" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Email * (nhận báo giá & mã tra cứu)", "Email * (for quote & tracking)")}
              <input className={field} name="email" type="email" autoComplete="email" required maxLength={254} placeholder="name@example.com" />
            </label>
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Số Zalo (để trống nếu trùng SĐT)", "Zalo (leave empty if same as phone)")}
              <input className={field} name="zalo" type="tel" maxLength={30} placeholder={tr(language, "Số Zalo nhận tin nhắn xác nhận", "Zalo number for confirmation")} />
            </label>
          </div>

          <div className="grid gap-1 border-t border-border pt-4">
            <span className={eyebrow}>02 / {tr(language, "Giao hàng", "Delivery")}</span>
            <h2 className="m-0 font-display text-[1.18rem] text-primary-strong">{tr(language, "Địa chỉ nhận hàng tại Việt Nam", "Delivery address in Vietnam")}</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Người nhận nếu khác bạn", "Recipient if different")}
              <input className={field} name="recipientName" autoComplete="shipping name" maxLength={120} />
            </label>
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "SĐT người nhận nếu khác", "Recipient phone if different")}
              <input className={field} name="recipientPhone" type="tel" autoComplete="shipping tel" maxLength={30} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Tỉnh / Thành phố *", "Province / City *")}
              <select className={field} name="province" required defaultValue="TP. Hồ Chí Minh">
                {VIETNAM_PROVINCES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Quận / Huyện *", "District *")}
              <input className={field} name="district" required maxLength={100} placeholder={tr(language, "Ví dụ: Quận 1, Hoàn Kiếm…", "e.g. District 1")} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Phường / Xã / Thị trấn *", "Ward / Commune *")}
              <input className={field} name="ward" required maxLength={100} placeholder={tr(language, "Ví dụ: Phường Bến Nghé…", "e.g. Ward name")} />
            </label>
            <label className="grid gap-1 text-[0.78rem] font-[600]">
              {tr(language, "Số nhà, tên đường, căn hộ *", "Street address, building *")}
              <input className={field} name="street" required maxLength={250} placeholder={tr(language, "Số nhà, tên đường, tòa nhà/tầng", "Street name, unit, building")} />
            </label>
          </div>

          <label className="grid gap-1 text-[0.78rem] font-[600]">
            {tr(language, "Thời gian ưu tiên giao hàng", "Preferred delivery timing")}
            <input className={field} name="deliveryPreference" maxLength={250} placeholder={tr(language, "Ví dụ: Giờ hành chính / Sau 18h / Cuối tuần", "e.g. Business hours / Weekend")} />
          </label>

          <div className="grid gap-1 border-t border-border pt-4">
            <span className={eyebrow}>03 / {tr(language, "Quà tặng & Lưu ý", "Gifting & Notes")}</span>
          </div>
          <label className="grid gap-1 text-[0.78rem] font-[600]">
            {tr(language, "Thiệp & Lời nhắn trao tặng (nếu là quà tặng)", "Gift card message (optional)")}
            <textarea className={`${field} min-h-20`} name="giftMessage" maxLength={500} placeholder={tr(language, "Lời chúc gửi gắm trong phong bao lụa Senova…", "Card message enclosed in the Senova silk sleeve…")} />
          </label>
          <label className="grid gap-1 text-[0.78rem] font-[600]">
            {tr(language, "Ghi chú thêm cho Concierge", "Additional notes for Concierge")}
            <textarea className={`${field} min-h-20`} name="notes" maxLength={2000} placeholder={tr(language, "Yêu cầu đặc biệt về niêm phong, hóa đơn hoặc thời điểm thưởng trà…", "Special packaging or timing requests…")} />
          </label>

          {/* Notification Mechanism Information */}
          <div className="grid gap-2 border-t border-border pt-4">
            <span className={eyebrow}>{tr(language, "04 / Kênh thông báo tiếp nhận", "04 / Notification Channels")}</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 border border-border bg-surface p-2.5 text-[0.78rem]">
                <Mail size={15} className="text-accent-gold shrink-0" />
                <span className="text-text-muted">{tr(language, "Email xác nhận tức thì & Báo giá chi tiết", "Instant Email confirmation & Quote")}</span>
              </div>
              <div className="flex items-center gap-2 border border-border bg-surface p-2.5 text-[0.78rem]">
                <MessageSquare size={15} className="text-accent-gold shrink-0" />
                <span className="text-text-muted">{tr(language, "Tin nhắn Zalo OA cập nhật tiến độ", "Zalo OA status update message")}</span>
              </div>
            </div>
          </div>

          <fieldset className="grid gap-2.5 border-t border-border pt-4 text-[0.8rem]">
            <legend className={`${eyebrow} mb-1.5`}>{tr(language, "Phương thức thanh toán dự kiến", "Preferred payment method")}</legend>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="radio" name="paymentPreference" value="BANK_TRANSFER_AFTER_CONFIRMATION" defaultChecked className="text-primary" />
              <span>{tr(language, "Chuyển khoản ngân hàng sau khi duyệt báo giá từ Concierge", "Bank transfer after Concierge quote approval")}</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="radio" name="paymentPreference" value="COD_AFTER_CONFIRMATION" className="text-primary" />
              <span>{tr(language, "Thanh toán khi nhận hàng (COD) sau khi kiểm tra niêm phong", "COD upon delivery and seal inspection")}</span>
            </label>
          </fieldset>

          <label className="flex items-start gap-2.5 border-t border-border pt-4 text-[0.76rem] leading-relaxed cursor-pointer">
            <input type="checkbox" name="policyConsent" value="yes" required className="mt-1 rounded border-border text-primary" />
            <span className="text-text-muted">
              {tr(
                language,
                "Tôi đồng ý để Concierge Senova liên hệ qua Email & Zalo để xác nhận sản phẩm, báo giá và lịch giao trước khi chốt đơn. Chưa có khoản tiền nào bị trừ ở bước này.",
                "I agree that Senova Concierge may contact me via Email & Zalo to confirm products, quote, and delivery schedule before order finalization. No payment is charged here.",
              )}
            </span>
          </label>

          {error ? (
            <p role="alert" className="m-0 border border-accent-strong bg-accent-strong/10 p-3 text-[0.78rem] font-[600] text-accent-strong">
              {error}
            </p>
          ) : null}

          <button
            className={button}
            type="submit"
            disabled={submitting || isLoading || !items.length || Boolean(invalidItems.length) || Boolean(catalogError)}
          >
            {submitting ? tr(language, "Đang gửi yêu cầu…", "Submitting…") : tr(language, "Gửi yêu cầu đặt trước", "Send preorder request")}
            <ArrowRight size={14} />
          </button>
        </form>

        <aside className={`${card} grid gap-3.5 lg:sticky lg:top-24`}>
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <span className={eyebrow}>{tr(language, "Lựa chọn của Quý khách", "Your selection")}</span>
            <Link href="/bag" className="text-[0.75rem] font-[600] text-primary hover:underline">
              {tr(language, "Chỉnh sửa", "Edit")}
            </Link>
          </div>
          {items.length ? (
            items.map((item) => <RequestLine key={`${item.productId}:${item.variantId}`} item={item} />)
          ) : (
            <p className="text-[0.8rem] text-text-muted">{tr(language, "Chưa có sản phẩm. Hãy chọn một cấu hình trước.", "Choose a configuration first.")}</p>
          )}
          {invalidItems.length ? (
            <p role="alert" className="text-[0.76rem] font-[600] text-accent-strong">
              {tr(language, "Có sản phẩm không còn nhận yêu cầu hoặc số lượng không hợp lệ.", "An item is unavailable or its quantity is invalid.")}
            </p>
          ) : null}
          {catalogError ? (
            <p role="alert" className="text-[0.76rem] font-[600] text-accent-strong">
              {tr(language, "Không thể xác minh sản phẩm lúc này. Vui lòng thử lại sau.", "Product availability cannot be verified right now.")}
            </p>
          ) : null}
          <p className="m-0 border-t border-border pt-3 text-[0.74rem] leading-relaxed text-text-muted">
            {tr(
              language,
              "Giá và biểu phí vận chuyển lụa sẽ được báo chi tiết qua Email & Zalo sau khi Concierge kiểm tra cấu hình.",
              "Detailed pricing and shipping fees will be confirmed via Email & Zalo after Concierge review.",
            )}
          </p>
        </aside>
      </div>
    </div>
  );
}

export function RequestSuccessPage() {
  const { language } = useLanguage();
  const { search } = useRouter();
  const params = new URLSearchParams(search);
  const id = params.get("request") ?? "";
  const email = params.get("email") ?? "";
  const phone = params.get("phone") ?? "";
  const token = id ? getRequestReceipt(id) : "";
  const isVi = language === "vi";

  return (
    <div className={`${shell} max-w-[760px]`}>
      <div className={`${card} grid w-full gap-5 py-8 px-6 sm:px-8`}>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-accent-gold bg-accent-gold/10 text-accent-strong">
            <Check size={18} />
          </span>
          <div>
            <span className={eyebrow}>{isVi ? "Đã tiếp nhận yêu cầu đặt trước" : "Preorder request received"}</span>
            <h1 className="m-0 mt-0.5 font-display text-[1.4rem] font-[400] text-primary-strong">
              {isVi ? "Trân trọng cảm ơn Quý khách đã chọn Senova." : "Thank you for choosing Senova."}
            </h1>
          </div>
        </div>

        <p className="m-0 text-[0.84rem] leading-relaxed text-text-muted">
          {isVi
            ? "Đội ngũ Concierge sẽ kiểm tra cấu hình, giá và lịch giao rồi liên hệ để Quý khách xác nhận. Quý khách chưa cần thanh toán ở bước này."
            : "The Senova Concierge will review your configuration, pricing, and timing, then reach out for your confirmation. No payment is required yet."}
        </p>

        {/* Transactional Notification Dispatch Feedback */}
        <div className="grid gap-2.5 border-y border-border py-4">
          <span className="text-[0.62rem] font-[700] uppercase tracking-[0.2em] text-accent-gold">
            {isVi ? "Thông báo đã gửi tự động" : "Automated notifications sent"}
          </span>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded border border-border bg-surface p-3">
              <CheckCircle2 size={15} className="mt-0.5 text-accent-strong shrink-0" />
              <div className="text-[0.76rem]">
                <strong className="block text-primary-strong">{isVi ? "Email xác nhận" : "Email Confirmation"}</strong>
                <span className="text-text-muted">
                  {isVi
                    ? `Đã gửi bản tóm tắt yêu cầu và hướng dẫn tới ${email || "email đăng ký"}.`
                    : `Request summary and instructions sent to ${email || "your email"}.`}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded border border-border bg-surface p-3">
              <CheckCircle2 size={15} className="mt-0.5 text-accent-strong shrink-0" />
              <div className="text-[0.76rem]">
                <strong className="block text-primary-strong">{isVi ? "Tin nhắn Zalo OA" : "Zalo OA Notification"}</strong>
                <span className="text-text-muted">
                  {isVi
                    ? `Đã gửi cập nhật tiếp nhận tới số ${phone || "số điện thoại của Quý khách"}.`
                    : `Status tracking notice dispatched to ${phone || "your registered phone"}.`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {id ? (
          <div className="grid gap-2 border-b border-border pb-4">
            <span className={eyebrow}>{isVi ? "Mã yêu cầu của Quý khách" : "Your request code"}</span>
            <strong className="break-all font-display text-[1.18rem] text-primary-strong">{id}</strong>
            {token ? (
              <>
                <span className={`${eyebrow} mt-2`}>{isVi ? "Khóa tra cứu riêng tư" : "Private tracking key"}</span>
                <code className="break-all rounded bg-surface px-2.5 py-1 text-[0.75rem] text-text-muted border border-border">
                  {token}
                </code>
                <span className="text-[0.7rem] text-text-soft">
                  {isVi
                    ? "Quý khách có thể lưu mã và khóa này để theo dõi tiến độ trên bất kỳ thiết bị nào."
                    : "Save both values to track progress on another device."}
                </span>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href={`/order-status${id ? `?request=${encodeURIComponent(id)}` : ""}`} className={button}>
            {isVi ? "Theo dõi hành trình yêu cầu" : "Track request journey"} <ArrowRight size={14} />
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-9 items-center justify-center border border-border-strong px-4 text-[0.72rem] font-[600] uppercase tracking-[0.12em] text-primary-strong hover:border-text transition-colors"
          >
            {isVi ? "Thưởng ngoạn thêm sản phẩm" : "Explore more products"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RequestStatusPage() {
  const { language } = useLanguage();
  const { search } = useRouter();
  const initialId = new URLSearchParams(search).get("request") ?? "";
  const [id, setId] = useState(initialId);
  const [token, setToken] = useState(() => initialId ? getRequestReceipt(initialId) : "");
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "BANK_TRANSFER">("BANK_TRANSFER");
  const [accepting, setAccepting] = useState(false);

  const refresh = useCallback(async (requestId: string, receiptToken: string, signal?: AbortSignal) => {
    if (!requestId || !receiptToken) return;
    setLoading(true);
    try {
      const next = await fetchRequestStatus(requestId.trim(), receiptToken.trim(), signal);
      setStatus(next);
      setError("");
      saveRequestReceipt(requestId.trim(), receiptToken.trim());
    } catch (reason) {
      if (signal?.aborted) return;
      setError(reason instanceof Error ? reason.message : tr(language, "Không thể tải trạng thái.", "Unable to load status."));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    if (!initialId || !token) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => { void refresh(initialId, token, controller.signal); }, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  // Initial lookup only; subsequent lookups are submitted explicitly.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  useEffect(() => {
    if (!status || !token) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh(status.id, token);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [refresh, status, token]);

  const statusText: Record<RequestStatus["status"], [string, string]> = {
    new: ["Đã tiếp nhận", "Received"],
    contacted: ["Đang liên hệ", "Contact in progress"],
    qualified: ["Đang xác nhận cấu hình", "Configuration review"],
    closed: ["Đã hoàn tất xử lý", "Review completed"],
  };
  const formatMoney = (value: number) => new Intl.NumberFormat(language === "vi" ? "vi-VN" : "en-US", { style: "currency", currency: "VND" }).format(value);

  async function acceptQuote() {
    if (!status?.quote || !token || accepting) return;
    setAccepting(true);
    setError("");
    try {
      await acceptRequestQuote(status.id, token, status.quote.version, paymentMethod);
      await refresh(status.id, token);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : tr(language, "Không thể xác nhận báo giá.", "Unable to accept the quote."));
    } finally {
      setAccepting(false);
    }
  }

  return <div className={`${shell} max-w-[980px]`}><header className="grid gap-4 border-b border-border-strong pb-10"><span className={eyebrow}>{tr(language, "Senova · Theo dõi", "Senova · Tracking")}</span><h1 className={heading}>{tr(language, "Hành trình yêu cầu của bạn.", "Your request journey.")}</h1><p className="max-w-2xl leading-7 text-text-muted">{tr(language, "Trạng thái được cập nhật từ đội ngũ Senova. Trang tự kiểm tra lại mỗi 30 giây khi bạn đang xem.", "Status comes from the Senova team. This page checks for updates every 30 seconds while open.")}</p></header>
    <form className={`${card} grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end`} onSubmit={(event) => { event.preventDefault(); setStatus(null); void refresh(id, token); }}>
      <label className="grid gap-2 text-sm font-semibold">{tr(language, "Mã yêu cầu", "Request code")}<input className={field} value={id} onChange={(event) => { setId(event.target.value); setToken(getRequestReceipt(event.target.value)); }} required /></label>
      <label className="grid gap-2 text-sm font-semibold">{tr(language, "Khóa theo dõi", "Tracking key")}<input className={field} value={token} onChange={(event) => setToken(event.target.value)} required autoComplete="off" /></label>
      <button className={button} disabled={loading} type="submit"><RefreshCw size={16} />{loading ? tr(language, "Đang tải", "Loading") : tr(language, "Tra cứu", "Check")}</button>
      {error ? <p role="alert" className="m-0 text-sm font-semibold text-accent-strong sm:col-span-3">{error}</p> : null}
    </form>
    {status ? <section className={`${card} grid gap-5`} aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><span className={eyebrow}>{status.id}</span><h2 className="mt-2 font-display text-[2rem] text-primary-strong">{status.order ? tr(language, "Đơn hàng của bạn", "Your order") : statusText[status.status]?.[language === "vi" ? 0 : 1] ?? status.status}</h2></div><span className="border border-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-primary">{status.order?.status ?? status.status}</span></div>
      <p className="m-0 text-sm text-text-muted">{tr(language, "Cập nhật", "Updated")}: {new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(status.order?.updatedAt ?? status.updatedAt))}</p>
      {status.order ? <div className="grid gap-2 border-t border-border pt-5 text-sm"><strong className="text-primary-strong">{status.order.id}</strong><span>{tr(language, "Tổng tiền", "Total")}: {formatMoney(status.order.totalAmount)}</span><span>{tr(language, "Thanh toán", "Payment")}: {status.order.paymentMethod === "COD" ? "COD" : tr(language, "Chuyển khoản sau xác nhận", "Bank transfer after confirmation")} · {status.order.paymentStatus}</span></div> : null}
      {status.items?.length ? <div className="grid gap-2 border-t border-border pt-5">{status.items.map((item, index) => <p className="m-0 text-sm text-text-muted" key={`${item.productName}:${index}`}>{item.quantity} × {item.productName}{item.variantName ? ` · ${item.variantName}` : ""}</p>)}</div> : null}
      {!status.quote ? <p className="m-0 border-t border-border pt-5 text-sm leading-6 text-text-muted">{tr(language, "Senova đang chuẩn bị báo giá và kiểm tra khả dụng. Bạn chưa cần thanh toán.", "Senova is preparing the quote and checking availability. No payment is due yet.")}</p> : null}
    </section> : null}
    {status?.quote && !status.order ? <section className={`${card} grid gap-5`}>
      <div><span className={eyebrow}>{tr(language, "Báo giá đã xác nhận", "Confirmed quote")}</span><h2 className="mt-2 font-display text-[2rem] text-primary-strong">{tr(language, "Dành riêng cho lựa chọn của bạn", "Prepared for your selection")}</h2></div>
      {status.quote.items.map((item, index) => <div key={`${item.productName}:${index}`} className="flex justify-between gap-4 border-b border-border pb-3 text-sm"><span>{item.quantity} × {item.productName} · {item.variantName}</span><strong>{formatMoney(item.lineTotal)}</strong></div>)}
      <div className="grid gap-2 text-sm"><div className="flex justify-between"><span>{tr(language, "Tạm tính", "Subtotal")}</span><span>{formatMoney(status.quote.subtotalAmount)}</span></div><div className="flex justify-between"><span>{tr(language, "Giao hàng", "Shipping")}</span><span>{formatMoney(status.quote.shippingAmount)}</span></div><div className="flex justify-between border-t border-border pt-3 text-base font-bold text-primary-strong"><span>{tr(language, "Tổng cộng", "Total")}</span><span>{formatMoney(status.quote.totalAmount)}</span></div></div>
      {status.quote.note ? <p className="m-0 text-sm leading-6 text-text-muted">{status.quote.note}</p> : null}
      <p className="m-0 text-xs text-text-muted">{tr(language, "Hiệu lực đến", "Valid until")}: {new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-US", { dateStyle: "medium" }).format(new Date(status.quote.expiresAt))}</p>
      {status.quote.status === "sent" && !status.quote.expired ? <div className="grid gap-4 border-t border-border pt-5"><fieldset className="grid gap-3 text-sm"><legend className="mb-3 font-bold text-primary-strong">{tr(language, "Chọn cách thanh toán sau khi đơn được xác nhận", "Choose payment after order confirmation")}</legend><label className="flex gap-3"><input type="radio" checked={paymentMethod === "BANK_TRANSFER"} onChange={() => setPaymentMethod("BANK_TRANSFER")} />{tr(language, "Chuyển khoản", "Bank transfer")}</label><label className="flex gap-3"><input type="radio" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} />COD</label></fieldset><button type="button" className={button} onClick={() => { void acceptQuote(); }} disabled={accepting}>{accepting ? tr(language, "Đang xác nhận…", "Confirming…") : tr(language, "Chấp nhận báo giá và tạo đơn", "Accept quote and place order")}</button><p className="m-0 text-xs leading-5 text-text-muted">{tr(language, "Chưa thu tiền ở bước này. Senova sẽ xác nhận đơn và hướng dẫn thanh toán.", "No payment is collected here. Senova will confirm the order and payment instructions.")}</p></div> : <p className="m-0 text-sm font-semibold text-accent-strong">{tr(language, "Báo giá không còn hiệu lực. Vui lòng liên hệ Senova để được cập nhật.", "This quote is no longer valid. Please contact Senova for an update.")}</p>}
      {error ? <p role="alert" className="m-0 text-sm text-accent-strong">{error}</p> : null}
    </section> : null}
  </div>;
}
