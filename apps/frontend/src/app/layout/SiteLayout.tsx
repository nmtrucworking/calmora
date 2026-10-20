import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Globe2, Mail, MapPin, Menu, Phone, ShoppingBag, X } from "lucide-react";
import { BrandLockup } from "@shared/components/branding/BrandLockup";
import type { BrandFooterGroup, BrandNavItem } from "@features/content/brand";
import { luxuryLayoutCopy } from "@features/content/luxuryCopy";
import { useLanguage } from "@app/providers/LanguageContext";
import { Link } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { cx } from "@shared/utils/classNames";
import styles from "./SiteLayout.module.css";
import { useInquiryBag } from "@app/providers/InquiryBagContext";
import { CartPopover } from "@features/commerce/components/CartPopover";

type SiteLayoutProps = {
  children: ReactNode;
  footerGroups?: BrandFooterGroup[];
  hasDarkHero?: boolean;
  isFullBleedContent?: boolean;
  isImmersive?: boolean;
  isLanding?: boolean;
  navItems?: BrandNavItem[];
};

const desktopNavLinkClass =
  "relative inline-flex h-9 flex-none items-center px-2 text-text-muted no-underline transition-colors duration-200 after:absolute after:inset-x-2 after:bottom-0 after:h-px after:origin-center after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:text-primary-strong hover:after:scale-x-100";
const mobileNavLinkClass =
  "min-h-11 border-l-2 border-l-transparent border-b border-border py-3 pl-3 text-[1.02rem] font-[650] text-text-muted no-underline transition-colors duration-200";

export function SiteLayout({
  children,
  footerGroups,
  hasDarkHero = false,
  isFullBleedContent = false,
  isImmersive = false,
  isLanding = false,
  navItems,
}: SiteLayoutProps) {
  const { pathname } = useRouter();
  const { language, toggleLanguage } = useLanguage();
  const { itemCount, openCart, toggleCart } = useInquiryBag();
  const copy = luxuryLayoutCopy[language];
  const activeNavItems = navItems ?? copy.navigation;
  const activeFooterGroups = footerGroups ?? copy.footerGroups;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavigationRef = useRef<HTMLDivElement>(null);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setNewsletterSubscribed(true);
      setNewsletterEmail("");
    }
  };

  useLayoutEffect(() => {
    if (isLanding && (!window.location.hash || window.location.hash === "#top")) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [isLanding]);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";

    if (!isMenuOpen) return () => {
      document.body.style.overflow = "";
    };

    const drawer = mobileNavigationRef.current;
    const focusable = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab" || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isTransparentHeader = (isLanding || isImmersive || hasDarkHero) && !isScrolled && !isMenuOpen;
  const desktopActiveNavClass = isTransparentHeader
    ? "!text-accent-gold after:!scale-x-100"
    : "!text-primary-strong after:!scale-x-100";
  const mobileActiveNavClass = "!border-l-accent-strong !text-primary-strong";
  const renderNavLinks = (variant: "desktop" | "mobile") =>
    (variant === "mobile" && !navItems ? [...activeNavItems, ...copy.mobileNavigation] : activeNavItems).map((item) => {
      const isActive =
        (item.href === "/" && (pathname === "/" || pathname === "")) ||
        pathname === item.href ||
        (item.href !== "/" && pathname.startsWith(`${item.href}/`));

      return (
        <Link
          key={`${variant}-${item.href}`}
          href={item.href}
          className={cx(
            variant === "desktop" ? desktopNavLinkClass : mobileNavLinkClass,
            variant === "desktop" && isTransparentHeader && "!text-text-inverse-muted hover:!text-text-inverse",
            isActive && (variant === "desktop" ? desktopActiveNavClass : mobileActiveNavClass),
          )}
          onClick={() => setIsMenuOpen(false)}
          tabIndex={variant === "mobile" && !isMenuOpen ? -1 : undefined}
        >
          {item.label}
        </Link>
      );
    });

  return (
    <div
      className={cx(
        styles.page,
        (isLanding || isImmersive) && styles.landingPage,
        "relative min-h-screen overflow-x-clip text-text isolate",
      )}
    >
      <a className="skip-link" href="#main-content">
        {language === "vi" ? "Bỏ qua đến nội dung chính" : "Skip to main content"}
      </a>
      <header
        className={cx(
          "fixed inset-x-0 top-0 z-40 border-b transition-[background,border-color,box-shadow,color] duration-300",
          isTransparentHeader
            ? "border-transparent bg-transparent text-text-inverse"
            : "border-border bg-[var(--header-bg)] text-text shadow-[0_10px_30px_rgba(16,26,22,0.06)]",
        )}
      >
        <div
          className={cx(
            "mx-auto grid max-w-[var(--page-max)] items-center gap-4 px-6 py-2.5 max-[900px]:grid-cols-[minmax(0,1fr)_auto] max-[900px]:px-4",
            isImmersive
              ? "grid-cols-[minmax(10rem,1fr)_auto]"
              : "grid-cols-[minmax(10rem,0.62fr)_minmax(0,1.32fr)_auto]",
          )}
        >
          <Link href="/" className="inline-flex min-h-11 min-w-0 items-center no-underline" aria-label="Senova by Calmora">
            <BrandLockup inverse={isTransparentHeader} />
          </Link>

          {!isImmersive ? <nav
            className={cx(
              "flex min-w-0 items-center justify-center gap-4 border-y px-2 py-1 text-[0.73rem] font-[620] uppercase tracking-[0.13em] max-[900px]:hidden",
              isTransparentHeader
                ? "border-[rgba(243,239,229,0.18)]"
                : "border-[rgba(31,95,68,0.16)] bg-[rgba(255,253,248,0.38)]",
            )}
            aria-label={copy.navAria}
          >
            {renderNavLinks("desktop")}
          </nav> : null}

          <div className="flex items-center justify-end gap-2 max-[520px]:gap-2">
            {!isImmersive ? (
              <button
                type="button"
                onClick={toggleCart}
                className={cx(
                  "relative inline-flex h-8 min-w-8 items-center justify-center gap-1.5 border px-2 text-[0.72rem] font-[600] transition-colors cursor-pointer",
                  isTransparentHeader
                    ? "border-[rgba(243,239,229,0.3)] text-text-inverse hover:border-accent-gold hover:text-accent-gold"
                    : "border-border text-primary-strong hover:border-border-strong",
                )}
                aria-label={language === "vi" ? `Danh sách chọn: ${itemCount} sản phẩm` : `Selection: ${itemCount} items`}
              >
                <ShoppingBag size={15} />
                {itemCount > 0 ? (
                  <span className="min-w-4 text-center text-[0.68rem] font-[700] tabular-nums text-accent-strong">
                    {itemCount}
                  </span>
                ) : null}
              </button>
            ) : null}
            {!isImmersive ? (
              itemCount > 0 ? (
                <Link
                  href="/order-request"
                  className={cx(
                    "inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap border px-3 text-[0.7rem] font-[650] uppercase tracking-[0.14em] no-underline transition-colors duration-200 max-[1120px]:hidden",
                    isTransparentHeader
                      ? "border-accent-gold bg-accent-gold text-[var(--senova-forest-black)] shadow-brand-sm hover:border-[var(--senova-gold-400)] hover:bg-[var(--senova-gold-400)]"
                      : "border-primary bg-primary text-on-primary hover:bg-primary-strong",
                  )}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {copy.preorder}
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openCart}
                  className={cx(
                    "inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap border px-3 text-[0.7rem] font-[650] uppercase tracking-[0.14em] transition-colors duration-200 max-[1120px]:hidden cursor-pointer",
                    isTransparentHeader
                      ? "border-[rgba(243,239,229,0.3)] bg-transparent text-text-inverse hover:border-accent-gold hover:text-accent-gold"
                      : "border-border bg-transparent text-primary-strong hover:border-border-strong",
                  )}
                >
                  {copy.preorder}
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </button>
              )
            ) : null}
            <button
              className={cx(
                "inline-flex h-8 items-center justify-center gap-1.5 border px-2.5 text-[0.68rem] font-[700] uppercase tracking-[0.12em]",
                isTransparentHeader
                  ? "border-[rgba(243,239,229,0.3)] bg-[rgba(255,250,240,0.04)] text-text-inverse hover:border-accent-gold hover:text-accent-gold"
                  : "border-border bg-transparent text-primary-strong hover:border-border-strong",
              )}
              type="button"
              aria-label={copy.languageToggle}
              onClick={toggleLanguage}
            >
              <Globe2 aria-hidden="true" className="h-3 w-3" />
              {language === "vi" ? "VI" : "EN"}
            </button>
            <button
              ref={menuButtonRef}
              className={cx(
                "hidden h-8 w-8 items-center justify-center border max-[900px]:inline-flex [&_svg]:h-[1rem] [&_svg]:w-[1rem]",
                isTransparentHeader
                  ? "border-[rgba(243,239,229,0.34)] text-text-inverse"
                  : "border-border-strong text-primary-strong",
              )}
              type="button"
              aria-label={isMenuOpen ? copy.menuClose : copy.menuOpen}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setIsMenuOpen((open) => !open)}
            >
              {isMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div
          ref={mobileNavigationRef}
          className={cx(
            "fixed inset-x-0 top-[3.75rem] hidden max-h-[calc(100svh-3.75rem)] -translate-y-[0.6rem] overflow-y-auto border-t border-border bg-page-bg p-4 opacity-0 shadow-brand-md transition duration-200 max-[900px]:block",
            isMenuOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none",
          )}
          aria-hidden={!isMenuOpen}
          id="mobile-navigation"
        >
          <nav className="grid gap-3" aria-label={copy.mobileNavAria}>
            {renderNavLinks("mobile")}
            <button
              type="button"
              className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] border border-primary bg-primary font-[650] text-[0.8rem] !text-on-primary uppercase tracking-[0.14em]"
              onClick={() => {
                setIsMenuOpen(false);
                openCart();
              }}
              tabIndex={isMenuOpen ? undefined : -1}
            >
              {copy.preorder} ({itemCount})
            </button>
          </nav>
        </div>
      </header>

      <CartPopover />

      <main
        id="main-content"
        tabIndex={-1}
        className={
          isLanding
            ? cx("relative z-10", styles.landingContentEffects)
            : isFullBleedContent
              ? cx("relative z-10", styles.contentEffects)
            : cx(
                "relative z-10 mx-auto max-w-[var(--page-max)] px-6 pt-[5.8rem] pb-[4.5rem] max-[900px]:px-4 max-[900px]:pt-[5rem] max-[900px]:pb-14",
                styles.contentEffects,
              )
        }
      >
        {children}
      </main>

      {!isImmersive ? (
        <footer className="relative z-10 overflow-hidden bg-[var(--footer-bg)] text-text-inverse">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(248,223,147,0.7),transparent)]" />
          
          <div className="mx-auto max-w-[1160px] px-6 pt-12 pb-8 max-[900px]:px-4 max-[900px]:pt-9">
            {/* Newsletter / Missives Section */}
            <div className="mb-10 border-b border-[rgba(243,239,229,0.12)] pb-8">
              <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-8 max-[820px]:grid-cols-1">
                <div>
                  <span className="text-[0.62rem] font-[700] uppercase tracking-[0.24em] text-accent-gold">
                    {language === "vi" ? "Thư nhã nhạc Senova" : "The Senova Missives"}
                  </span>
                  <h3 className="m-0 mt-1 font-display text-[1.25rem] font-[400] text-text-inverse">
                    {language === "vi"
                      ? "Đón nhận thông điệp tinh tuyển về mùa trà sen Tây Hồ."
                      : "Receive curated notes on seasonal West Lake lotus tea."}
                  </h3>
                  <p className="mt-1.5 mb-0 text-[0.76rem] leading-relaxed text-text-inverse-muted">
                    {language === "vi"
                      ? "Cập nhật các đợt ướp trà giới hạn, câu chuyện nghệ nhân và đặc quyền dành cho khách hàng thân thiết."
                      : "Updates on limited scented harvests, artisan stories, and private concierge privileges."}
                  </p>
                </div>

                <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2">
                  {newsletterSubscribed ? (
                    <div className="border border-accent-gold/40 bg-accent-gold/10 px-4 py-2.5 text-[0.76rem] text-accent-gold">
                      {language === "vi"
                        ? "Trân trọng cảm ơn Quý khách đã đăng ký nhận thông điệp từ Senova."
                        : "Thank you for subscribing to Senova missives."}
                    </div>
                  ) : (
                    <div className="flex gap-2 max-[500px]:flex-col">
                      <input
                        type="email"
                        required
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder={language === "vi" ? "Nhập địa chỉ email của Quý khách…" : "Enter your email address…"}
                        className="h-9 min-w-0 flex-1 border border-[rgba(243,239,229,0.2)] bg-[rgba(255,255,255,0.04)] px-3 text-[0.78rem] text-text-inverse placeholder:text-text-inverse-soft outline-none focus:border-accent-gold"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center justify-center border border-accent-gold bg-accent-gold px-4 text-[0.68rem] font-[700] uppercase tracking-[0.14em] text-[var(--senova-forest-black)] hover:bg-[var(--senova-gold-400)] transition-colors"
                      >
                        {language === "vi" ? "Đăng ký" : "Subscribe"}
                      </button>
                    </div>
                  )}
                  <span className="text-[0.66rem] text-text-inverse-soft">
                    {language === "vi"
                      ? "Senova tôn trọng sự riêng tư và cam kết không gửi thư rác."
                      : "Senova respects your discretion. Unsubscribe anytime."}
                  </span>
                </form>
              </div>
            </div>

            {/* Main Brand & Navigation Grid */}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-x-12 gap-y-8 max-[900px]:grid-cols-1">
              <div className="grid gap-4">
                <div>
                  <BrandLockup size="sm" inverse />
                  <p className="mt-3 mb-0 max-w-[24rem] text-[0.76rem] leading-[1.7] text-text-inverse-muted">
                    {copy.summary}
                  </p>
                  <p className="mt-2 mb-0 max-w-[24rem] text-[0.7rem] leading-[1.6] text-text-inverse-soft">
                    {language === "vi"
                      ? "Senova là dự án trà văn hóa do Calmora phát triển, tôn vinh nghệ thuật ướp sen cổ truyền."
                      : "Senova is a cultural tea project by Calmora, dedicated to heritage lotus scenting."}
                  </p>
                </div>

                <div className="border-t border-[rgba(243,239,229,0.12)] pt-3 text-[0.72rem] text-text-inverse-soft">
                  <p className="m-0 font-[650] uppercase tracking-[0.16em] text-accent-gold mb-1.5 text-[0.64rem]">
                    {language === "vi" ? "Dịch vụ Concierge riêng biệt" : "Private Concierge Care"}
                  </p>
                  <p className="m-0 leading-relaxed">
                    {language === "vi"
                      ? "Tư vấn cấu hình quà tặng doanh nghiệp & cá nhân: 09:00 – 18:00 (Thứ 2 – Thứ 7)"
                      : "Bespoke corporate & personal gifting consultation: 09:00 – 18:00 (Mon – Sat)"}
                  </p>
                </div>
              </div>

              <nav className="grid grid-cols-3 gap-6 max-[560px]:grid-cols-2" aria-label="Footer">
                {activeFooterGroups.map((group) => (
                  <div key={group.title} className="grid content-start gap-1">
                    <h2 className="m-0 mb-2.5 text-[0.64rem] font-[700] uppercase tracking-[0.22em] text-accent-gold">
                      {group.title}
                    </h2>
                    {group.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="inline-flex min-h-6 items-center text-[0.75rem] text-text-inverse-muted no-underline transition-colors hover:text-accent-gold"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </nav>

              {/* Bottom Copyright & Origin bar */}
              <div className="col-span-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 border-t border-[rgba(243,239,229,0.12)] pt-5 text-[0.68rem] text-text-inverse-soft max-[760px]:grid-cols-1">
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail aria-hidden="true" className="h-3 w-3 text-accent-gold" />
                    senova.calmora@gmail.com
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone aria-hidden="true" className="h-3 w-3 text-accent-gold" />
                    +84 (0) 90 123 4567
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="h-3 w-3 text-accent-gold" />
                    Ho Chi Minh & Hanoi, Vietnam
                  </span>
                </div>
                <span>© {new Date().getFullYear()} Senova by Calmora · Tất cả quyền được bảo lưu</span>
              </div>
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
