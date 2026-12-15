import { lazy, Suspense, useEffect } from "react";
import { RouterProvider } from "@app/router/RouterContext";
import { useRouter } from "@app/router/RouterState";
import { SiteLayout } from "@app/layout/SiteLayout";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { pageTransitionVariants } from "@shared/motion/animationSystem";
import { type SenovaProduct } from "@features/products/data/products";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { commerceText, getLocalizedProduct, getLocalizedSeo } from "@features/content/i18n";
import { useLanguage, type Language } from "@app/providers/LanguageContext";
import { canonicalBaseUrl, pageSeo, type SeoContent } from "@features/content/sitePages";
import { localizedStandardPages, publicSeo } from "@features/content/publicI18n";
import { trackEvent } from "@shared/analytics/analytics";
import { publicRoutePaths } from "@app/router/registeredRoutes";
import { WebsiteEntryExperience } from "@app/entry/WebsiteEntryExperience";
import { getQrRecord } from "@features/qr/services/qrRegistry";
import { useQrAccess } from "@features/qr/services/useQrAccess";
import { publicImageUrl } from "@shared/utils/publicImageUrl";

const landingPath = publicRoutePaths.home;

const loadLandingPage = () => import("@features/landing/page");
const loadStoryPage = () => import("@features/story/page");
const loadAboutPage = () => import("@features/about/page");
const loadTeamPage = () => import("@features/team/page");
const loadProductsPage = () => import("@features/products/pages/ProductsPage");
const loadProductDetailPage = () => import("@features/products/pages/ProductDetailPage");
const loadStandardPage = () => import("@features/system/pages/SystemPages/StandardPage");
const loadExperiencePage = () => import("@features/qr/pages/ExperiencePage");
const loadFeedbackPage = () => import("@features/qr/pages/FeedbackPage");
const loadContactPage = () => import("@features/inquiry/pages/ContactPage");
const loadPartnersPage = () => import("@features/inquiry/pages/PartnersPage");
const loadThankYouPage = () => import("@features/inquiry/pages/ThankYouPage");
const loadQrRedirectPage = () => import("@features/qr/pages/QrRedirectPage");
const loadTracePage = () => import("@features/trace/pages/TracePage");
const loadTraceSupportPage = () => import("@features/trace/pages/TraceSupportPage");
const loadNotFoundPage = () => import("@features/system/pages/NotFoundPage");
const loadCommercePages = () => import("@features/commerce/pages");
const loadAdminApp = () => import("@features/admin/AdminApp");

const SenovaLandingPage = lazy(loadLandingPage);
const StoryPage = lazy(loadStoryPage);
const AboutPage = lazy(loadAboutPage);
const TeamPage = lazy(loadTeamPage);
const ProductsPage = lazy(loadProductsPage);
const ProductDetailPage = lazy(loadProductDetailPage);
const StandardPage = lazy(loadStandardPage);
const ExperiencePage = lazy(loadExperiencePage);
const FeedbackPage = lazy(loadFeedbackPage);
const ContactPage = lazy(loadContactPage);
const PartnersPage = lazy(loadPartnersPage);
const ThankYouPage = lazy(loadThankYouPage);
const QrRedirectPage = lazy(loadQrRedirectPage);
const TracePage = lazy(loadTracePage);
const TraceSupportPage = lazy(loadTraceSupportPage);
const NotFoundPage = lazy(loadNotFoundPage);
const loadRequestFlow = () => import("@features/commerce/pages/RequestFlow");
const CheckoutPage = lazy(() => loadRequestFlow().then((module) => ({ default: module.RequestCheckoutPage })));
const CheckoutThankYouPage = lazy(() => loadRequestFlow().then((module) => ({ default: module.RequestSuccessPage })));
const BagPage = lazy(() => loadRequestFlow().then((module) => ({ default: module.RequestBagPage })));
const OrderStatusPage = lazy(() => loadRequestFlow().then((module) => ({ default: module.RequestStatusPage })));
const ServicePage = lazy(() => loadCommercePages().then((module) => ({ default: module.ServicePage })));
const PolicyPage = lazy(() => loadCommercePages().then((module) => ({ default: module.PolicyPage })));
const AdminApp = lazy(loadAdminApp);
const hiddenPublicPaths = new Set([
  "/collections",
  "/search",
  "/wishlist",
  "/account",
  "/account/orders",
  "/account/wishlist",
  "/journal",
]);

function RouteFallback() {
  const { language } = useLanguage();
  return (
    <div
      className="grid min-h-[60vh] place-items-center bg-[var(--surface)] text-primary-strong"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3" aria-hidden="true">
        <span className="font-display text-[1.35rem] tracking-[0.22em]">SENOVA</span>
        <span className="h-px w-16 origin-left animate-pulse bg-accent-strong" />
      </div>
      <span className="sr-only">{language === "vi" ? "Đang tải nội dung" : "Loading content"}</span>
    </div>
  );
}

function Redirect({ to }: { to: string }) {
  const { navigate } = useRouter();

  useEffect(() => {
    navigate(to);
  }, [navigate, to]);

  return <RouteFallback />;
}

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);

  if (!element) {
    element = document.createElement("meta");
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element?.setAttribute(key, value);
  });
}

function updateMetadata(pathname: string, language: Language, activeProduct?: SenovaProduct) {
  const metadataPath = hiddenPublicPaths.has(pathname) || pathname.startsWith("/collections/") || pathname.startsWith("/journal/")
    ? "/404"
    : pathname;
  const baseProduct =
    metadataPath.startsWith("/products/") ||
    metadataPath.startsWith("/experience/") ||
    metadataPath.startsWith("/feedback/")
      ? activeProduct
      : undefined;
  const product = baseProduct ? getLocalizedProduct(baseProduct, language) : undefined;
  const isQrExclusiveRoute =
    metadataPath.startsWith("/q/") ||
    metadataPath.startsWith("/experience/") ||
    metadataPath.startsWith("/feedback/");
  const qrSeo: SeoContent | undefined = isQrExclusiveRoute
    ? {
        title: metadataPath.startsWith("/q/")
          ? "QR Senova | Calmora"
          : (language === "vi" ? `Trải nghiệm QR ${product?.name ?? "Senova"} | Calmora` : `Senova QR Experience ${product?.name ?? ""} | Calmora`),
        description: language === "vi"
          ? "Trang trải nghiệm độc quyền dành cho khách hàng quét mã QR trên bao bì sản phẩm Senova."
          : "Exclusive experience for customers scanning the Senova packaging QR code.",
        robots: "noindex,nofollow",
      }
    : undefined;
  const traceSeo: SeoContent | undefined = metadataPath === "/trace" || metadataPath.startsWith("/trace/")
    ? {
        title: language === "vi" ? "Truy xuất sản phẩm Senova | Calmora" : "Senova product traceability | Calmora",
        description: language === "vi"
          ? "Kiểm tra nguồn gốc lô, trạng thái kích hoạt và bằng chứng dữ liệu của sản phẩm Senova."
          : "Check a Senova product batch, activation status and data proof.",
        robots: "noindex,follow",
      }
    : undefined;
  const fallbackSeo: SeoContent = traceSeo ?? qrSeo ?? publicSeo[language][metadataPath] ?? product?.seo ?? publicSeo[language]["/404"] ?? pageSeo["/404"];
  const seo = getLocalizedSeo(metadataPath, fallbackSeo, language);
  const canonicalPath = traceSeo || qrSeo || pageSeo[metadataPath] || commerceText[language].seo[metadataPath] || product ? metadataPath : "/404";
  const canonical = `${canonicalBaseUrl}${canonicalPath === "/" ? "" : canonicalPath}`;
  const imagePath = publicImageUrl(seo.image ?? "/assets/brand/calmora-mark.png");
  const image = imagePath.startsWith("http") ? imagePath : `${canonicalBaseUrl}${imagePath}`;

  document.title = seo.title;
  upsertMeta('meta[name="description"]', { name: "description", content: seo.description });
  upsertMeta('meta[name="robots"]', { name: "robots", content: seo.robots ?? "index,follow" });
  upsertMeta('meta[property="og:title"]', { property: "og:title", content: seo.title });
  upsertMeta('meta[property="og:description"]', {
    property: "og:description",
    content: seo.description,
  });
  upsertMeta('meta[property="og:image"]', { property: "og:image", content: image });
  upsertMeta('meta[property="og:url"]', { property: "og:url", content: canonical });
  upsertMeta('meta[name="twitter:card"]', { name: "twitter:card", content: "summary_large_image" });
  upsertMeta('meta[property="og:locale"]', { property: "og:locale", content: language === "vi" ? "vi_VN" : "en_US" });

  let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement("link");
    canonicalLink.rel = "canonical";
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonical;

  let structuredData = document.head.querySelector<HTMLScriptElement>('#senova-structured-data');
  if (!structuredData) {
    structuredData = document.createElement("script");
    structuredData.id = "senova-structured-data";
    structuredData.type = "application/ld+json";
    document.head.appendChild(structuredData);
  }
  const organizationSchema = metadataPath === publicRoutePaths.about
    ? {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Calmora",
        url: `${canonicalBaseUrl}/about`,
        brand: { "@type": "Brand", name: "Senova" },
      }
    : metadataPath === publicRoutePaths.team
      ? {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Calmora",
          url: `${canonicalBaseUrl}/team`,
          brand: { "@type": "Brand", name: "Senova" },
          member: [
            { "@type": "Person", name: "Nguyễn Minh Trúc", jobTitle: language === "vi" ? "Công nghệ, dữ liệu và trải nghiệm số" : "Technology, Data & Digital Experience" },
            { "@type": "Person", name: "Trần Quốc Khánh", jobTitle: language === "vi" ? "Mô hình kinh doanh và vận hành" : "Business Model & Operations" },
            { "@type": "Person", name: "Nguyễn Ngọc Thảo Vy", jobTitle: language === "vi" ? "Sản phẩm, dược và kiểm soát chất lượng" : "Product, Pharmacy & Quality Control" },
          ],
        }
      : {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Senova",
          url: canonicalBaseUrl,
          parentOrganization: { "@type": "Organization", name: "Calmora" },
        };

  structuredData.textContent = JSON.stringify(
    product
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description,
          image: publicImageUrl(product.image).startsWith("http") ? publicImageUrl(product.image) : `${canonicalBaseUrl}${publicImageUrl(product.image)}`,
          brand: { "@type": "Brand", name: "Senova" },
          manufacturer: { "@type": "Organization", name: "Calmora" },
        }
      : organizationSchema,
  );
}

function PublicRoutes() {
  const { pathname, search } = useRouter();
  const { language } = useLanguage();
  const { getProductBySlug, isLoading: isCatalogLoading } = useProductCatalog();
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const productSlug = normalizedPath.split("/")[2] ?? "";
  const product = getProductBySlug(productSlug);
  const qrCode = normalizedPath.startsWith("/q/") ? normalizedPath.replace("/q/", "") : "";
  const isTraceRoot = normalizedPath === "/trace";
  const traceSupportCode = normalizedPath.startsWith("/trace/") && normalizedPath.endsWith("/support")
    ? normalizedPath.slice("/trace/".length, -"/support".length).replace(/\/+$/, "")
    : "";
  const traceCode = !traceSupportCode && normalizedPath.startsWith("/trace/") ? normalizedPath.replace("/trace/", "") : "";
  const serviceContent = commerceText[language].services[normalizedPath];
  const policyContent = commerceText[language].policies[normalizedPath];

  useEffect(() => {
    updateMetadata(normalizedPath, language, product);
    trackEvent({ eventName: "page_view", path: `${normalizedPath}${search}` });
  }, [language, normalizedPath, product, search]);

  let pageComponent;
  if (
    isCatalogLoading &&
    (normalizedPath.startsWith("/products/") ||
      normalizedPath.startsWith("/experience/") ||
      normalizedPath.startsWith("/feedback/"))
  ) {
    pageComponent = <RouteFallback />;
  } else if (normalizedPath === landingPath) {
    pageComponent = <SenovaLandingPage />;
  } else if (normalizedPath === publicRoutePaths.about) {
    pageComponent = <AboutPage />;
  } else if (normalizedPath === publicRoutePaths.team) {
    pageComponent = <TeamPage />;
  } else if (normalizedPath === publicRoutePaths.story) {
    pageComponent = <StoryPage />;
  } else if (normalizedPath === publicRoutePaths.products) {
    pageComponent = <ProductsPage />;
  } else if (normalizedPath.startsWith("/products/")) {
    pageComponent = product ? <ProductDetailPage product={product} /> : <NotFoundPage />;
  } else if (normalizedPath === "/collections" || normalizedPath.startsWith("/collections/")) {
    pageComponent = <Redirect to="/products" />;
  } else if (normalizedPath === publicRoutePaths.orderRequest) {
    pageComponent = <CheckoutPage />;
  } else if (normalizedPath === publicRoutePaths.orderRequestSuccess) {
    pageComponent = <CheckoutThankYouPage />;
  } else if (normalizedPath === "/bag") {
    pageComponent = <BagPage />;
  } else if (normalizedPath === "/order-status") {
    pageComponent = <OrderStatusPage />;
  } else if (["/checkout", "/reorder", "/pre-order"].includes(normalizedPath)) {
    pageComponent = <Redirect to={`/order-request${search}`} />;
  } else if (normalizedPath === "/checkout/thank-you") {
    pageComponent = <Redirect to={`/order-request/success${search}`} />;
  } else if (serviceContent) {
    pageComponent = <ServicePage content={serviceContent} />;
  } else if (policyContent) {
    pageComponent = <PolicyPage content={policyContent} />;
  } else if (hiddenPublicPaths.has(normalizedPath) || normalizedPath.startsWith("/journal/")) {
    pageComponent = <NotFoundPage />;
  } else if (normalizedPath.startsWith("/experience/")) {
    pageComponent = product ? <ExperiencePage product={product} /> : <NotFoundPage />;
  } else if (normalizedPath.startsWith("/feedback/")) {
    pageComponent = product ? <FeedbackPage product={product} /> : <NotFoundPage />;
  } else if (normalizedPath === publicRoutePaths.contact) {
    pageComponent = <ContactPage />;
  } else if (normalizedPath === publicRoutePaths.partners) {
    pageComponent = <PartnersPage />;
  } else if (normalizedPath === publicRoutePaths.thankYou) {
    pageComponent = <ThankYouPage />;
  } else if (normalizedPath === publicRoutePaths.ritual) {
    pageComponent = <StandardPage content={localizedStandardPages[language]["/ritual"]} showProducts />;
  } else if (normalizedPath === publicRoutePaths.seasonal) {
    pageComponent = <StandardPage content={localizedStandardPages[language]["/seasonal"]} showProducts />;
  } else if (normalizedPath === publicRoutePaths.privacy) {
    pageComponent = <StandardPage content={localizedStandardPages[language]["/privacy"]} />;
  } else if (normalizedPath === publicRoutePaths.terms) {
    pageComponent = <StandardPage content={localizedStandardPages[language]["/terms"]} />;
  } else if (qrCode) {
    pageComponent = <QrRedirectPage code={qrCode} />;
  } else if (isTraceRoot) {
    pageComponent = <TracePage publicCode="" />;
  } else if (traceSupportCode) {
    pageComponent = <TraceSupportPage publicCode={traceSupportCode} />;
  } else if (traceCode) {
    pageComponent = <TracePage publicCode={traceCode} />;
  } else {
    pageComponent = <NotFoundPage />;
  }

  const routedPage = (
    <Suspense fallback={<RouteFallback />}>
      <AnimatePresence initial={false}>
        <motion.div
          key={pathname}
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={pageTransitionVariants}
        >
          {pageComponent}
        </motion.div>
      </AnimatePresence>
    </Suspense>
  );

  const isTraceRoute = normalizedPath === "/trace" || normalizedPath.startsWith("/trace/");
  const isExperienceRoute = normalizedPath.startsWith("/experience/") && Boolean(product);
  const { hasAccess: hasProductQrAccess } = useQrAccess(product?.slug, {
    requireUrlTicket: isExperienceRoute,
  });
  const isGatedFeedbackRoute =
    normalizedPath.startsWith("/feedback/") && Boolean(product) && !hasProductQrAccess;
  const isFullBleedContent =
    isTraceRoute ||
    isExperienceRoute ||
    isGatedFeedbackRoute ||
    normalizedPath === publicRoutePaths.about ||
    normalizedPath === publicRoutePaths.team ||
    normalizedPath === "/products" ||
    (normalizedPath.startsWith("/products/") && Boolean(product)) ||
    normalizedPath === "/ritual" ||
    normalizedPath === "/gifting";
  const isImmersiveExperience = isExperienceRoute && hasProductQrAccess;
  const hasDarkHero =
    isTraceRoute ||
    isExperienceRoute ||
    isGatedFeedbackRoute ||
    normalizedPath === publicRoutePaths.about ||
    normalizedPath === publicRoutePaths.team ||
    normalizedPath === "/ritual" ||
    normalizedPath === "/gifting";

  return (
    <SiteLayout
      isLanding={pathname === landingPath}
      hasDarkHero={hasDarkHero}
      isFullBleedContent={isFullBleedContent}
      isImmersive={isImmersiveExperience}
    >
      {routedPage}
    </SiteLayout>
  );
}

function AppRoutes() {
  const { pathname } = useRouter();

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminApp />
      </Suspense>
    );
  }

  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const qrCode = normalizedPath.startsWith("/q/") ? normalizedPath.slice(3) : "";
  const qrRecord = qrCode ? getQrRecord(qrCode) : undefined;
  const isDirectQrOrTraceFlow =
    normalizedPath === "/trace" ||
    normalizedPath.startsWith("/trace/") ||
    normalizedPath.startsWith("/q/") ||
    normalizedPath.startsWith("/experience/") ||
    Boolean(qrRecord?.destination.startsWith("/experience/"));

  return (
    <WebsiteEntryExperience suppressAudio={isDirectQrOrTraceFlow}>
      <PublicRoutes />
    </WebsiteEntryExperience>
  );
}

export default function AppRouter() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <AppRoutes />
      </RouterProvider>
    </MotionConfig>
  );
}

