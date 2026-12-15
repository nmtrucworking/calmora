import type { Language } from "@app/providers/LanguageContext";
import { orderedLuxuryProducts, productLuxuryCopy } from "@features/content/luxuryCopy";
import {
  products as seedProducts,
  type ProductId,
  type SenovaProduct,
} from "@features/products/data/products";

export type CatalogDataSource = "api" | "mock-fallback";

export type ResolvedPublicProduct = {
  id: string;
  slug: string;
  name: string;
  role: string;
  eyebrow: string;
  tagline: string;
  description: string;
  shortDescription: string;
  priceLabel: string;
  availability: string;
  image: string;
  heroAlt: string;
  primaryAction: { label: string; href: string };
  secondaryAction: { label: string; href: string };
  variants: SenovaProduct["variants"];
  shippingNote: string;
  includedItems: string[];
  dimensions: string;
  brewingNotes: string[];
  giftOptions: string[];
  highlights: string[];
  suitableFor: string[];
  experienceSteps: { title: string; text: string }[];
  culturalNote: string;
  materialNotes: { title: string; text: string }[];
  hasEditorialTemplate: boolean;
  isAdminCustomized: boolean;
  catalogSource: CatalogDataSource;
};

function isKnownProductId(slug: string): slug is ProductId {
  return slug === "classic" || slug === "petal-pack" || slug === "gift-set";
}

export function sortCatalogProducts(items: SenovaProduct[]): SenovaProduct[] {
  const priority = new Map<string, number>(
    orderedLuxuryProducts.map((slug, index) => [slug, index]),
  );
  return [...items]
    .filter((item) => item.status !== "draft" && item.status !== "archived")
    .sort((a, b) => {
      const rankA = priority.get(a.slug) ?? 99;
      const rankB = priority.get(b.slug) ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name, "vi");
    });
}

export function resolvePublicProduct(
  product: SenovaProduct,
  language: Language,
  catalogSource: CatalogDataSource = "api",
): ResolvedPublicProduct {
  const knownSlug = isKnownProductId(product.slug) ? product.slug : undefined;
  const luxuryVi = knownSlug ? productLuxuryCopy.vi[knownSlug] : undefined;
  const luxuryLocalized = knownSlug ? productLuxuryCopy[language][knownSlug] : undefined;
  const seedMatch = seedProducts.find((item) => item.slug === product.slug);

  const changedFromSeed = (
    liveValue: string | undefined,
    ...defaults: (string | undefined)[]
  ): boolean => {
    const trimmed = liveValue?.trim();
    if (!trimmed) return false;
    return !defaults.some((candidate) => candidate && candidate.trim() === trimmed);
  };

  const nameCustomized = changedFromSeed(product.name, seedMatch?.name, luxuryVi?.name);
  const roleCustomized = changedFromSeed(product.role, seedMatch?.role, luxuryVi?.role);
  const taglineCustomized = changedFromSeed(product.tagline, seedMatch?.tagline, luxuryVi?.tagline);
  const shortDescCustomized = changedFromSeed(
    product.shortDescription,
    seedMatch?.shortDescription,
    luxuryVi?.shortDescription,
  );
  const imageCustomized = changedFromSeed(product.image, seedMatch?.image, luxuryVi?.image);
  const isAdminCustomized =
    !knownSlug ||
    nameCustomized ||
    roleCustomized ||
    taglineCustomized ||
    shortDescCustomized ||
    imageCustomized;

  const pickAdminText = (
    liveValue: string | undefined,
    localizedEditorial: string | undefined,
    customized: boolean,
    fallback = "",
  ): string => {
    const live = liveValue?.trim();
    if (language === "vi" || !localizedEditorial || customized) {
      return live || localizedEditorial || fallback;
    }
    return localizedEditorial || live || fallback;
  };

  const resolvedRole = pickAdminText(product.role, luxuryLocalized?.role, roleCustomized, "Senova");
  const resolvedName = pickAdminText(product.name, luxuryLocalized?.name, nameCustomized, product.slug);
  const resolvedTagline = pickAdminText(
    product.tagline,
    luxuryLocalized?.tagline,
    taglineCustomized,
    product.shortDescription || resolvedName,
  );
  const resolvedShortDescription = pickAdminText(
    product.shortDescription,
    luxuryLocalized?.shortDescription,
    shortDescCustomized,
    resolvedTagline,
  );
  const resolvedDescription =
    language === "vi" || !luxuryLocalized?.description || shortDescCustomized
      ? product.description?.trim() || product.shortDescription?.trim() || luxuryLocalized?.description || resolvedShortDescription
      : luxuryLocalized.description;

  const defaultHighlights =
    language === "vi"
      ? [
          resolvedShortDescription,
          "Cấu hình và số lượng được đội ngũ Senova xác nhận riêng trước khi chuẩn bị.",
        ].filter(Boolean)
      : [
          resolvedShortDescription,
          "Configuration and quantity are confirmed directly by Senova before preparation.",
        ].filter(Boolean);

  const defaultExperienceSteps =
    language === "vi"
      ? [
          { title: "Chuẩn bị", text: "Kiểm tra hướng dẫn và thông số pha đi kèm phiên bản sản phẩm." },
          { title: "Pha & Thưởng thức", text: "Thực hiện thao tác chậm rãi để cảm nhận trọn vẹn hương sen và vị trà." },
        ]
      : [
          { title: "Prepare", text: "Check the brewing guidance included with your product configuration." },
          { title: "Brew & Savour", text: "Take a quiet pause to enjoy the harmony of lotus aroma and tea." },
        ];

  const defaultMaterialNotes =
    language === "vi"
      ? [
          {
            title: "Nguyên liệu tuyển chọn",
            text: "Kết hợp búp sen An Giang và nền trà xanh cao nguyên Lâm Đồng theo tiêu chuẩn Senova.",
          },
        ]
      : [
          {
            title: "Curated Botanicals",
            text: "Crafted with An Giang lotus and Lam Dong highland green tea under Senova standards.",
          },
        ];

  return {
    id: product.id,
    slug: product.slug,
    name: resolvedName,
    role: resolvedRole,
    eyebrow:
      luxuryLocalized?.eyebrow ??
      product.eyebrow?.trim() ??
      `${resolvedRole} / Senova`,
    tagline: resolvedTagline,
    description: resolvedDescription,
    shortDescription: resolvedShortDescription,
    priceLabel:
      product.priceLabel?.trim() ||
      luxuryLocalized?.priceLabel ||
      (language === "vi" ? "Liên hệ để nhận giá dự kiến" : "Contact for estimated pricing"),
    availability:
      product.availability?.trim() ||
      luxuryLocalized?.availability ||
      (language === "vi" ? "Đang nhận yêu cầu đặt trước" : "Open for preorder inquiry"),
    image: product.image?.trim() || luxuryLocalized?.image || "/assets/products/petal-pack-optimized.jpg",
    heroAlt: product.heroAlt?.trim() || luxuryLocalized?.heroAlt || resolvedName,
    primaryAction: luxuryLocalized?.primaryAction ??
      product.primaryAction ?? {
        label: language === "vi" ? "Gửi yêu cầu đặt trước" : "Send preorder request",
        href: `/order-request?product=${encodeURIComponent(product.slug)}`,
      },
    secondaryAction: luxuryLocalized?.secondaryAction ??
      product.secondaryAction ?? {
        label: language === "vi" ? "Đặt trước" : "Pre-order",
        href: `/order-request?product=${encodeURIComponent(product.slug)}`,
      },
    variants: product.variants ?? [],
    shippingNote:
      product.shippingNote?.trim() ||
      (language === "vi"
        ? "Senova sẽ xác nhận thời gian chuẩn bị và phạm vi giao hàng sau khi nhận yêu cầu."
        : "Senova will confirm preparation timing and delivery scope upon receiving your request."),
    includedItems:
      product.includedItems?.length
        ? language === "vi" || !luxuryLocalized
          ? product.includedItems
          : luxuryLocalized.includedItems
        : (luxuryLocalized?.includedItems ?? [resolvedName]),
    dimensions:
      (language === "vi" ? product.dimensions?.trim() : luxuryLocalized?.dimensions) ||
      luxuryLocalized?.dimensions ||
      product.dimensions?.trim() ||
      (language === "vi" ? "Quy cách đóng gói xác nhận theo cấu hình." : "Packaging dimensions confirmed per configuration."),
    brewingNotes:
      product.brewingNotes?.length
        ? language === "vi" || !luxuryLocalized
          ? product.brewingNotes
          : luxuryLocalized.brewingNotes
        : (luxuryLocalized?.brewingNotes ?? []),
    giftOptions:
      product.giftOptions?.length
        ? language === "vi" || !luxuryLocalized
          ? product.giftOptions
          : luxuryLocalized.giftOptions
        : (luxuryLocalized?.giftOptions ?? []),
    highlights:
      luxuryLocalized?.highlights ??
      (product.highlights?.length ? product.highlights : defaultHighlights),
    suitableFor:
      luxuryLocalized?.suitableFor ??
      (product.suitableFor?.length ? product.suitableFor : []),
    experienceSteps:
      luxuryLocalized?.experienceSteps ??
      (product.experienceSteps?.length ? product.experienceSteps : defaultExperienceSteps),
    culturalNote:
      luxuryLocalized?.culturalNote ??
      resolvedDescription,
    materialNotes: luxuryLocalized?.materialNotes ?? defaultMaterialNotes,
    hasEditorialTemplate: Boolean(luxuryLocalized),
    isAdminCustomized,
    catalogSource,
  };
}
