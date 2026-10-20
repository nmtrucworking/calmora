import { useEffect, useRef } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useLanguage } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { useInquiryBag } from "@app/providers/InquiryBagContext";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { getLocalizedProduct } from "@features/content/i18n";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import { cx } from "@shared/utils/classNames";

export function CartPopover() {
  const { language } = useLanguage();
  const { products } = useProductCatalog();
  const {
    items,
    itemCount,
    isCartOpen,
    closeCart,
    updateLine,
    removeLine,
    addedItem,
    addError,
  } = useInquiryBag();
  const { navigate } = useRouter();
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, closeCart]);

  // Prevent background scroll when cart drawer is open
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const isVi = language === "vi";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-popover-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[rgba(16,26,22,0.45)] backdrop-blur-[2px] transition-opacity duration-300"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Popover / Drawer Container */}
      <div
        ref={popoverRef}
        className={cx(
          "relative z-10 flex h-full w-full max-w-[24rem] flex-col border-l border-[rgba(243,239,229,0.2)]",
          "bg-[var(--surface-strong)] text-[var(--text)] shadow-[0_20px_60px_rgba(0,0,0,0.25)]",
          "animate-in slide-in-from-right duration-300 ease-out",
        )}
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <span className="text-[0.62rem] font-[650] uppercase tracking-[0.2em] text-accent-strong">
              {isVi ? "Senova · Danh sách chọn" : "Senova · Selection Bag"}
            </span>
            <h2 id="cart-popover-title" className="m-0 mt-0.5 font-display text-[1.15rem] font-[450] text-primary-strong">
              {isVi ? "Giỏ hàng của Quý khách" : "Your Selection"}
              {itemCount > 0 ? (
                <span className="ml-2 text-[0.8rem] font-sans font-normal text-text-muted">
                  ({itemCount} {isVi ? "sản phẩm" : "items"})
                </span>
              ) : null}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="grid h-8 w-8 place-items-center rounded-full border border-border text-text-muted transition-colors hover:border-text hover:text-text"
            aria-label={isVi ? "Đóng danh sách" : "Close bag"}
          >
            <X size={16} />
          </button>
        </header>

        {/* Notices */}
        {addError ? (
          <div className="border-b border-accent-strong/20 bg-accent-strong/10 px-5 py-2.5 text-[0.78rem] text-accent-strong">
            {addError}
          </div>
        ) : null}

        {addedItem ? (
          <div className="flex items-center gap-2 border-b border-accent-gold/20 bg-accent-gold/10 px-5 py-2 text-[0.75rem] text-primary-strong">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-gold shrink-0" />
            <span>
              {isVi ? "Đã thêm" : "Added"}: <strong>{addedItem.productName}</strong> ({addedItem.variantName})
            </span>
          </div>
        ) : null}

        {/* Item List / Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full border border-border bg-surface text-text-soft">
                <ShoppingBag size={20} />
              </div>
              <p className="mt-4 font-display text-[1.05rem] text-primary-strong">
                {isVi ? "Danh sách chọn đang trống" : "Your selection is empty"}
              </p>
              <p className="mt-1 max-w-[16rem] text-[0.8rem] leading-relaxed text-text-muted">
                {isVi
                  ? "Mời Quý khách khám phá các tạo tác trà sen thủ công và lựa chọn cấu hình phù hợp."
                  : "Explore handcrafted lotus tea creations and select your preferred configuration."}
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate("/products");
                }}
                className="mt-6 inline-flex h-9 items-center justify-center gap-2 border border-primary bg-primary px-5 text-[0.72rem] font-[650] uppercase tracking-[0.14em] text-on-primary transition-opacity hover:opacity-90"
              >
                {isVi ? "Khám phá bộ sưu tập" : "Explore collection"}
                <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {items.map((item) => {
                const product = products.find((p) => p.slug === item.productId);
                if (!product) return null;
                const localized = getLocalizedProduct(product, language);
                const variant = product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
                const minQty = Math.max(product.commerce?.minimumQuantity ?? 1, variant?.minimumQuantity ?? 1);
                const maxQty = Math.min(product.commerce?.maximumQuantity ?? 1000, variant?.maximumQuantity ?? 1000);

                return (
                  <article key={`${item.productId}:${item.variantId}`} className="flex gap-3.5 py-4">
                    <img
                      src={publicImageUrl(product.image)}
                      alt={localized.name}
                      className="h-16 w-16 shrink-0 rounded-[var(--radius-sm,4px)] border border-border object-contain bg-surface p-1"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={closeCart}
                            className="font-display text-[0.92rem] font-[450] text-primary-strong no-underline hover:text-accent-strong"
                          >
                            {localized.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeLine(item.productId, item.variantId)}
                            className="text-text-soft hover:text-accent-strong transition-colors p-1"
                            aria-label={isVi ? "Xóa sản phẩm" : "Remove item"}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <p className="m-0 text-[0.75rem] text-text-muted">{variant?.label}</p>
                        <p className="m-0 mt-0.5 text-[0.78rem] font-[600] text-accent-strong">{localized.priceLabel}</p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-border-strong">
                          <button
                            type="button"
                            onClick={() => updateLine(item.productId, item.variantId, { quantity: item.quantity - 1 })}
                            disabled={item.quantity <= minQty}
                            className="grid h-6 w-6 place-items-center text-text-muted hover:text-text disabled:opacity-30"
                            aria-label={isVi ? "Giảm" : "Decrease"}
                          >
                            <Minus size={11} />
                          </button>
                          <span className="min-w-6 text-center text-[0.75rem] font-[600] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateLine(item.productId, item.variantId, { quantity: item.quantity + 1 })}
                            disabled={item.quantity >= maxQty}
                            className="grid h-6 w-6 place-items-center text-text-muted hover:text-text disabled:opacity-30"
                            aria-label={isVi ? "Tăng" : "Increase"}
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                        <span className="text-[0.72rem] text-text-soft">
                          {isVi ? "Số lượng" : "Qty"}: {item.quantity}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {items.length > 0 ? (
          <footer className="border-t border-border bg-surface px-5 py-4">
            <p className="m-0 mb-3 text-[0.7rem] leading-relaxed text-text-soft">
              {isVi
                ? "Chưa thu tiền ở bước này. Concierge Senova sẽ liên hệ xác nhận giá, thời gian chuẩn bị và biểu phí giao lụa trước khi chốt đơn."
                : "No payment is collected yet. Senova Concierge will confirm pricing, preparation time and delivery before finalizing."}
            </p>

            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate("/order-request");
                }}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 border border-primary bg-primary px-4 text-[0.72rem] font-[650] uppercase tracking-[0.14em] text-on-primary transition-opacity hover:opacity-90"
              >
                {isVi ? "Tiến hành gửi yêu cầu đặt trước" : "Proceed to preorder request"}
                <ArrowRight size={13} />
              </button>

              <button
                type="button"
                onClick={closeCart}
                className="inline-flex min-h-9 w-full items-center justify-center border border-border-strong bg-transparent px-4 text-[0.72rem] font-[600] uppercase tracking-[0.12em] text-text-muted transition-colors hover:border-text hover:text-text"
              >
                {isVi ? "Tiếp tục lựa sản phẩm" : "Continue shopping"}
              </button>
            </div>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
