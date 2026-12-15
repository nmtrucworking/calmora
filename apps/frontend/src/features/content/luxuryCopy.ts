import type { Language } from "@app/providers/LanguageContext";
import type { ProductId } from "@features/products/data/products";

export type CraftsmanshipPillar = {
  title: string;
  tagline: string;
  text: string;
  image: string;
  iconName: "flower" | "sparkles" | "compass" | "shield";
  tag: string;
};

export const craftsmanshipPillars: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: CraftsmanshipPillar[];
  }
> = {
  vi: {
    eyebrow: "Quy chuẩn chế tác",
    title: "Sự giao hòa giữa Sen An Giang và Trà Lâm Đồng.",
    subtitle: "Mỗi tạo tác Senova kết nối búp sen sấy khô nguyên bông cùng nền trà xanh cao nguyên thanh mượt.",
    pillars: [
      {
        title: "Búp sen sấy khô An Giang",
        tagline: "Đầm sen phù sa ngọt đầu nguồn sông Hậu",
        text: "Thu hái lúc rạng đông khi búp vừa hàm tiếu, sấy khô nguyên bông ở nhiệt độ thấp để giữ trọn hình hài và hương sen thuần khiết.",
        image: "/assets/brand/about/calmora-material-hero-720.webp",
        iconName: "flower",
        tag: "Nguyên liệu tuyển chọn",
      },
      {
        title: "Trà xanh cao nguyên Lâm Đồng",
        tagline: "Búp trà sương mù giàu L-theanine thanh mượt",
        text: "Tuyển chọn búp trà non Bảo Lộc – Cầu Đất ít chát gắt, định lượng chuẩn xác trong lòng búp sen sấy khô để nâng đỡ hương hoa tự nhiên.",
        image: "/assets/tea-ritual/step-2.png",
        iconName: "sparkles",
        tag: "Trà nền cao nguyên",
      },
      {
        title: "Liên Trà Hoà Thức",
        tagline: "Lục thức đánh thức năm giác quan & kết nối số",
        text: "Quét QR ngay khi mở hộp để thực hành Tĩnh Quan – Khai Liên – Tức Hương – Giao Hoà – Tĩnh Đợi – Thưởng Vị trên búp sen thật.",
        image: "/assets/UX/petal-pack/open.png",
        iconName: "compass",
        tag: "Nghi thức độc bản",
      },
      {
        title: "Bảo chứng nguồn gốc",
        tagline: "Minh bạch chuỗi cung ứng bằng mã QR",
        text: "Mỗi sản phẩm mang mã định danh riêng, cho phép tra cứu vùng nguyên liệu, thợ ướp trà và chứng nhận.",
        image: "/assets/brand/about/calmora-process-01-720.webp",
        iconName: "shield",
        tag: "Minh bạch xuất xứ",
      },
    ],
  },
  en: {
    eyebrow: "Artisan Standards",
    title: "Harmony of An Giang Lotus & Lam Dong Tea.",
    subtitle: "Each Senova creation unites whole dried An Giang lotus buds with silky highland green tea.",
    pillars: [
      {
        title: "Whole Dried An Giang Lotus Bud",
        tagline: "Gathered at dawn across Hau River wetlands",
        text: "Harvested at daybreak while half-open and gently dried whole to preserve natural blossom geometry and floral sweetness.",
        image: "/assets/brand/about/calmora-material-hero-720.webp",
        iconName: "flower",
        tag: "Curated Terroir",
      },
      {
        title: "Lam Dong Highland Green Tea",
        tagline: "Misty plateau tea rich in L-theanine",
        text: "Young highland tea leaves from Bao Loc – Cau Dat crafted for low astringency, cradling pure lotus aroma without bitterness.",
        image: "/assets/tea-ritual/step-2.png",
        iconName: "sparkles",
        tag: "Highland Tea Base",
      },
      {
        title: "Liên Trà Hoà Thức",
        tagline: "Six movements uniting five senses & digital story",
        text: "Scan the QR upon unboxing to experience Tĩnh Quan, Khai Liên, Tức Hương, Giao Hoà, Tĩnh Đợi, and Thưởng Vị with a real lotus bud.",
        image: "/assets/UX/petal-pack/open.png",
        iconName: "compass",
        tag: "Signature Ritual",
      },
      {
        title: "Certified Origin & Purity",
        tagline: "Traceable provenance via unique QR",
        text: "Every item bears an authenticated identification code tracking harvest pond, artisan, and safety testings.",
        image: "/assets/brand/about/calmora-process-01-720.webp",
        iconName: "shield",
        tag: "Transparent Heritage",
      },
    ],
  },
};

type LinkCopy = {
  label: string;
  href: string;
};

type ProductLuxuryCopy = {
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
  primaryAction: LinkCopy;
  secondaryAction: LinkCopy;
  variants: { id: string; label: string; note: string }[];
  includedItems: string[];
  dimensions: string;
  brewingNotes: string[];
  giftOptions: string[];
  highlights: string[];
  suitableFor: string[];
  experienceSteps: { title: string; text: string }[];
  culturalNote: string;
  materialNotes: { title: string; text: string }[];
};

export type LuxuryLandingCopy = {
  hero: {
    eyebrow: string;
    title: string;
    lines: string[];
    description: string;
    primary: LinkCopy;
    secondary: LinkCopy;
    imageAlt: string;
    scrollHint: string;
  };
  signature: {
    eyebrow: string;
    title: string;
    text: string;
    steps: string[];
    imageAlt: string;
  };
  ritual: {
    eyebrow: string;
    title: string;
    text: string;
    steps: { number: string; title: string; text: string; productId: ProductId; image?: string }[];
  };
  collection: {
    eyebrow: string;
    title: string;
    text: string;
  };
  culture: {
    eyebrow: string;
    title: string;
    text: string;
    points: { title: string; text: string }[];
  };
  gift: {
    eyebrow: string;
    title: string;
    text: string;
    primary: LinkCopy;
    secondary: LinkCopy;
  };
  finalCta: {
    eyebrow: string;
    title: string;
    text: string;
    primary: LinkCopy;
    secondary: LinkCopy;
  };
};

export type LuxuryLayoutCopy = {
  brand: string;
  summary: string;
  navAria: string;
  mobileNavAria: string;
  menuOpen: string;
  menuClose: string;
  languageToggle: string;
  preorder: string;
  navigation: LinkCopy[];
  mobileNavigation: LinkCopy[];
  footerGroups: { title: string; links: LinkCopy[] }[];
};

export const luxuryLayoutCopy: Record<Language, LuxuryLayoutCopy> = {
  vi: {
    brand: "SENOVA by Calmora",
    summary:
      "Senova đặt trà hương sen trong một trải nghiệm có hình dáng, thao tác và câu chuyện để trao đi.",
    navAria: "Điều hướng chính",
    mobileNavAria: "Điều hướng di động",
    menuOpen: "Mở menu",
    menuClose: "Đóng menu",
    languageToggle: "Đổi ngôn ngữ",
    preorder: "Đặt trước",
    navigation: [
      { label: "Sản phẩm", href: "/products" },
      { label: "Nghi thức", href: "/ritual" },
      { label: "Câu chuyện", href: "/story" },
      { label: "Thương hiệu", href: "/about" },
      { label: "Quà tặng", href: "/gifting" },
    ],
    mobileNavigation: [{ label: "Đội ngũ", href: "/team" }],
    footerGroups: [
      {
        title: "Senova",
        links: [
          { label: "Bộ sưu tập", href: "/products" },
          { label: "Nghi thức", href: "/ritual" },
          { label: "Câu chuyện", href: "/story" },
          { label: "Mùa sen", href: "/seasonal" },
        ],
      },
      {
        title: "Về Calmora",
        links: [
          { label: "Thương hiệu", href: "/about" },
          { label: "Đội ngũ", href: "/team" },
          { label: "Hợp tác", href: "/partners" },
          { label: "Liên hệ", href: "/contact" },
        ],
      },
      {
        title: "Dịch vụ & chính sách",
        links: [
          { label: "Chọn sản phẩm", href: "/products" },
          { label: "Quà tặng", href: "/gifting" },
          { label: "Giao hàng", href: "/shipping" },
          { label: "Đổi trả", href: "/returns" },
          { label: "Dữ liệu cá nhân", href: "/privacy" },
          { label: "Điều khoản", href: "/terms" },
        ],
      },
    ],
  },
  en: {
    brand: "SENOVA by Calmora",
    summary:
      "Senova frames lotus tea through form, gesture and story, prepared for tasting and gifting.",
    navAria: "Primary navigation",
    mobileNavAria: "Mobile navigation",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    languageToggle: "Switch language",
    preorder: "Pre-order",
    navigation: [
      { label: "Products", href: "/products" },
      { label: "Ritual", href: "/ritual" },
      { label: "Story", href: "/story" },
      { label: "Brand", href: "/about" },
      { label: "Gifting", href: "/gifting" },
    ],
    mobileNavigation: [{ label: "Team", href: "/team" }],
    footerGroups: [
      {
        title: "Senova",
        links: [
          { label: "Collection", href: "/products" },
          { label: "Ritual", href: "/ritual" },
          { label: "Story", href: "/story" },
          { label: "Lotus season", href: "/seasonal" },
        ],
      },
      {
        title: "About Calmora",
        links: [
          { label: "Brand", href: "/about" },
          { label: "Team", href: "/team" },
          { label: "Partnerships", href: "/partners" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Service & policies",
        links: [
          { label: "Choose a product", href: "/products" },
          { label: "Gifting", href: "/gifting" },
          { label: "Shipping", href: "/shipping" },
          { label: "Returns", href: "/returns" },
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
        ],
      },
    ],
  },
};

export const luxuryLandingCopy: Record<Language, LuxuryLandingCopy> = {
  vi: {
    hero: {
      eyebrow: "Senova Petal Pack · Liên Trà Hoà Thức",
      title: "Một búp sen. Một lần pha. Lục thức giao hoà.",
      lines: ["Một búp sen.", "Một lần pha.", "Liên Trà Hoà Thức."],
      description:
        "Phần trà xanh Lâm Đồng cho một lần pha đặt giữa lòng búp sen An Giang sấy khô nguyên bông — quét mã QR ngay khi mở hộp để bước vào Liên Trà Hoà Thức.",
      primary: { label: "Khám phá Petal Pack", href: "/products/petal-pack" },
      secondary: { label: "Xem Liên Trà Hoà Thức", href: "/ritual" },
      imageAlt: "Senova Petal Pack búp sen sấy khô nguyên bông đặt trên nền chất liệu tối",
      scrollHint: "Cuộn để mở câu chuyện",
    },
    signature: {
      eyebrow: "Sản phẩm biểu tượng",
      title: "Petal Pack khởi mở hành trình Liên Trà Hoà Thức.",
      text:
        "Ngay khi mở hộp và quét mã QR, người dùng được dẫn dắt qua sáu thức tuần tự trên búp sen An Giang sấy khô nguyên bông ôm phần trà xanh Lâm Đồng định lượng — kết nối trọn vẹn cảm quan vật lý và câu chuyện văn hoá số.",
      steps: [
        "Quét QR mở hộp & Tĩnh Quan — Ngắm dáng sen, chạm nét mộc",
        "Khai Liên & Tức Hương — Tách nhẹ cánh ngoài, đón hương mộc đầu tiên",
        "Giao Hoà & Tĩnh Đợi — Pha nguyên búp 85°C, ủ 3 phút nghe chuyện Việt",
        "Thưởng Vị — Cảm nhận hậu vị thanh ngọt, truy xuất lô & lưu dư âm",
      ],
      imageAlt: "Cận cảnh Senova Petal Pack như sản phẩm chủ đạo",
    },
    ritual: {
      eyebrow: "Liên Trà Hoà Thức",
      title: "Sáu thức giao hoà giữa sen, trà và chuyện Việt.",
      text:
        "Quét mã QR ngay khi mở hộp để không gian số đồng hành cùng bạn qua từng cử chỉ vật lý — bấm giờ 3 phút tĩnh đợi nghe chuyện văn hoá và khép lại bằng truy xuất nguồn gốc minh bạch.",
      steps: [
        {
          number: "01",
          title: "Tĩnh Quan · Ngắm & Chạm",
          text: "Quét QR mở hộp, ngắm dáng búp sen sấy khô nguyên bông và nâng nhẹ ở phần đáy.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/touch.png",
        },
        {
          number: "02",
          title: "Khai Liên · Tách Cánh",
          text: "Tách nhẹ các lớp cánh ngoài để đánh thức sen; giữ nguyên cánh và túi trà trong lòng búp.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/open.png",
        },
        {
          number: "03",
          title: "Tức Hương · Đón Hương",
          text: "Chậm một nhịp thở, thưởng làn hương sen An Giang quyện trà xanh Lâm Đồng trước khi chạm nước.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/sense.png",
        },
        {
          number: "04",
          title: "Giao Hoà · Pha Nguyên Búp",
          text: "Đặt nguyên búp vào ly, giữ dây túi lọc bên ngoài và rót chậm 220 ml nước ấm 85°C quanh búp.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/brew.png",
        },
        {
          number: "05",
          title: "Tĩnh Đợi · Ủ Trà Nghe Chuyện",
          text: "Đếm ngược 3 phút ngắm cánh sen bung mở trong làn nước ấm và lắng nghe audio kể chuyện Việt.",
          productId: "classic",
          image: "/assets/UX/petal-pack/wait.png",
        },
        {
          number: "06",
          title: "Thưởng Vị · Lưu Giữ Dư Âm",
          text: "Thưởng sắc trà vàng thanh, ghi lại thức đáng nhớ nhất, tra cứu nguồn gốc lô và gửi phản hồi.",
          productId: "gift-set",
          image: "/assets/UX/petal-pack/enjoy.png",
        },
      ],
    },
    collection: {
      eyebrow: "Hệ sản phẩm Senova",
      title: "Ba vai trò, một hệ sản phẩm.",
      text:
        "Petal Pack giữ vị trí biểu tượng; Classic là nhịp dùng hằng ngày; Gift Set đưa câu chuyện vào một món quà có chuẩn bị.",
    },
    culture: {
      eyebrow: "Chất liệu văn hóa",
      title: "Văn hóa nằm trong thao tác và chất liệu.",
      text:
        "Senova không dùng hoa sen như họa tiết trang trí dày đặc. Câu chuyện được kể qua cách mở, cách pha, thẻ QR và cảm giác của giấy, trà, cánh sen.",
      points: [
        {
          title: "Sen trong đời sống Việt",
          text: "Hình ảnh sen được giữ tiết chế, xuất hiện như vật liệu và hành động hơn là biểu tượng phủ kín giao diện.",
        },
        {
          title: "QR tiếp nối câu chuyện",
          text: "Sau khi cầm sản phẩm, người dùng có thể đọc hướng dẫn, câu chuyện ngắn và gửi phản hồi.",
        },
        {
          title: "Quà tặng có dụng ý",
          text: "Gift Set ưu tiên lời nhắn, trình tự mở hộp và vai trò của người nhận trong trải nghiệm.",
        },
      ],
    },
    gift: {
      eyebrow: "Trải nghiệm quà tặng",
      title: "Một món quà cần khoảng lặng ở đúng nơi.",
      text:
        "Gift Set kết hợp trà, Petal Pack, thẻ câu chuyện và bao bì vật liệu để người nhận bước vào trải nghiệm theo một trình tự rõ ràng.",
      primary: { label: "Khám phá Senova Gift Set", href: "/products/gift-set" },
      secondary: { label: "Trao đổi đơn quà tặng", href: "/contact?topic=gift-set" },
    },
    finalCta: {
      eyebrow: "Senova by Calmora",
      title: "Sen trà giao hòa, chuyện Việt ngân nga.",
      text: "Khám phá bộ sưu tập hoặc gửi yêu cầu đặt trước để Senova tư vấn cấu hình phù hợp.",
      primary: { label: "Khám phá bộ sưu tập", href: "/products" },
      secondary: { label: "Đặt trước", href: "/order-request" },
    },
  },
  en: {
    hero: {
      eyebrow: "Senova Petal Pack · Liên Trà Hoà Thức",
      title: "One lotus bud. One brew. Six movements in harmony.",
      lines: ["One lotus bud.", "One brew.", "Liên Trà Hoà Thức."],
      description:
        "A single-brew Lam Dong green tea portion nestled inside a whole dried An Giang lotus bud — scan the QR upon unboxing to enter Liên Trà Hoà Thức.",
      primary: { label: "Explore Petal Pack", href: "/products/petal-pack" },
      secondary: { label: "Explore Liên Trà Hoà Thức", href: "/ritual" },
      imageAlt: "Senova Petal Pack whole dried lotus bud on a dark material surface",
      scrollHint: "Scroll to open the story",
    },
    signature: {
      eyebrow: "Signature Product",
      title: "Petal Pack opens the Liên Trà Hoà Thức journey.",
      text:
        "Right upon unboxing and scanning the QR code, you are guided through six mindful movements with a whole dried An Giang lotus bud cradling portioned Lam Dong green tea — uniting physical senses with digital storytelling.",
      steps: [
        "Scan QR & Tĩnh Quan — Observe the blossom, hold its quiet form",
        "Khai Liên & Tức Hương — Part outer petals gently, breathe the dry aroma",
        "Giao Hoà & Tĩnh Đợi — Brew whole bud at 85°C, steep 3 min with audio story",
        "Thưởng Vị — Savour golden liquor, inspect provenance & share reflection",
      ],
      imageAlt: "Close view of Senova Petal Pack as the signature product",
    },
    ritual: {
      eyebrow: "Liên Trà Hoà Thức · Lotus–Tea Harmony Ritual",
      title: "Six movements where lotus, tea and Vietnamese stories meet.",
      text:
        "Scan the package QR right upon unboxing so the digital space accompanies every physical gesture — timing the 3-minute narrated steep and closing with verified batch provenance.",
      steps: [
        {
          number: "01",
          title: "Tĩnh Quan · Still Gaze",
          text: "Scan QR upon unboxing, admire the whole dried lotus bud and hold gently at its base.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/touch.png",
        },
        {
          number: "02",
          title: "Khai Liên · Petal Unfolding",
          text: "Part the outer petals slightly to awaken the bud while keeping petals and tea sachet intact.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/open.png",
        },
        {
          number: "03",
          title: "Tức Hương · First Breath",
          text: "Slow one breath and inhale pure An Giang lotus meeting Lam Dong green tea before pouring water.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/sense.png",
        },
        {
          number: "04",
          title: "Giao Hoà · Harmonious Infusion",
          text: "Place the whole bud in a cup, keep the string outside and slowly pour 220 ml of ~85°C water.",
          productId: "petal-pack",
          image: "/assets/UX/petal-pack/brew.png",
        },
        {
          number: "05",
          title: "Tĩnh Đợi · Quiet Steep & Story",
          text: "Count down 3 minutes watching the petals open while listening to the narrated Vietnamese story.",
          productId: "classic",
          image: "/assets/UX/petal-pack/wait.png",
        },
        {
          number: "06",
          title: "Thưởng Vị · Savour & Resonance",
          text: "Savour the luminous liquor, record your favourite movement, inspect provenance and leave feedback.",
          productId: "gift-set",
          image: "/assets/UX/petal-pack/enjoy.png",
        },
      ],
    },
    collection: {
      eyebrow: "Senova Collection",
      title: "Three roles, one product system.",
      text:
        "Petal Pack is the signature; Classic holds the daily rhythm; Gift Set carries the story into prepared gifting.",
    },
    culture: {
      eyebrow: "Cultural Material",
      title: "Culture lives in gesture and material.",
      text:
        "Senova avoids treating lotus as dense decoration. The story appears through opening, brewing, QR cards and the feeling of paper, tea and petals.",
      points: [
        {
          title: "Lotus in Vietnamese life",
          text: "The lotus is handled with restraint, appearing as material and action rather than a repeated motif.",
        },
        {
          title: "QR continues the story",
          text: "After receiving the product, clients can read guidance, a short story and leave feedback.",
        },
        {
          title: "Gifting with intent",
          text: "Gift Set prioritizes message, unboxing sequence and the recipient's role in the experience.",
        },
      ],
    },
    gift: {
      eyebrow: "Gift Experience",
      title: "A gift needs silence in the right place.",
      text:
        "Gift Set combines tea, Petal Pack, story card and material packaging so the recipient can enter the experience in a clear order.",
      primary: { label: "Explore Senova Gift Set", href: "/products/gift-set" },
      secondary: { label: "Discuss gifting", href: "/contact?topic=gift-set" },
    },
    finalCta: {
      eyebrow: "Senova by Calmora",
      title: "Lotus and tea in dialogue, a Vietnamese story carried forward.",
      text: "Explore the collection or send a preorder request so Senova can advise the right configuration.",
      primary: { label: "Explore collection", href: "/products" },
      secondary: { label: "Pre-order", href: "/order-request" },
    },
  },
};

export const productLuxuryCopy: Record<Language, Record<ProductId, ProductLuxuryCopy>> = {
  vi: {
    "petal-pack": {
      name: "Senova Petal Pack",
      role: "Mở",
      eyebrow: "Mở / Trải nghiệm chủ đạo",
      tagline: "Một búp sen cho một lần pha.",
      description:
        "Phần trà xanh Lâm Đồng cho một lần pha, đặt trong túi lọc nằm giữa lòng búp sen An Giang sấy khô nguyên bông.",
      shortDescription:
        "Sản phẩm biểu tượng của Senova, biến thao tác pha trà thành một khoảnh khắc mở, chạm hương và thưởng thức.",
      priceLabel: "Liên hệ để nhận giá dự kiến",
      availability: "Lô trải nghiệm PP-2601-A đang nhận yêu cầu",
      image: "/assets/products/petal-pack-optimized.jpg",
      heroAlt: "Senova Petal Pack búp sen sấy khô nguyên bông với phần trà bên trong",
      primaryAction: { label: "Khởi mở Liên Trà Hoà Thức", href: "/experience/petal-pack" },
      secondaryAction: { label: "Đặt trước Petal Pack", href: "/order-request?product=petal-pack" },
      variants: [
        { id: "petal-single", label: "Set 6 Petal Pack", note: "Trải nghiệm cá nhân" },
        { id: "petal-hosting", label: "Set 18 Petal Pack", note: "Cho buổi thử trà và quầy trải nghiệm" },
      ],
      includedItems: [
        "Búp sen sấy khô nguyên bông Petal Pack",
        "Trà xanh Lâm Đồng túi lọc cho một lần pha",
        "Thẻ QR kích hoạt Liên Trà Hoà Thức & truy xuất lô",
        "Cẩm nang lục thức thưởng trà",
      ],
      dimensions: "Mỗi Petal Pack được bảo quản trong khay riêng, hộp 18 x 12 x 7 cm.",
      brewingNotes: ["Quét QR ngay khi mở hộp · Tách nhẹ cánh ngoài", "Giao Hoà: Pha nguyên búp với 220 ml nước ≈ 85°C", "Tĩnh Đợi 3 phút nghe chuyện Việt rồi Thưởng Vị"],
      giftOptions: ["Thiệp cá nhân hóa", "QR lời nhắn", "Gói riêng từng khách mời"],
      highlights: [
        "Một phần trà xanh Lâm Đồng tương ứng với một lần pha chuẩn vị",
        "Búp sen An Giang sấy khô nguyên bông mở ra hành trình Liên Trà Hoà Thức",
        "Quét QR ngay khi mở hộp để web dẫn dắt 6 thức và đếm ngược 3 phút nghe chuyện",
        "Khép kín trải nghiệm từ cảm quan vật lý đến truy xuất nguồn gốc và phản hồi",
      ],
      suitableFor: [
        "Tasting sản phẩm",
        "Booth trải nghiệm",
        "Quà tặng nhỏ có câu chuyện",
        "Người quan tâm thiết kế và nghi thức trà",
      ],
      experienceSteps: [
        { title: "Tĩnh Quan · Ngắm & Chạm", text: "Quét QR ngay khi mở hộp, quan sát dáng búp sen sấy khô nguyên bông và nâng nhẹ ở phần đáy." },
        { title: "Khai Liên · Tách Nhẹ", text: "Mở nhẹ một khoảng giữa các cánh ngoài; không tháo rời cánh sen và không lấy túi trà ra khỏi búp." },
        { title: "Tức Hương · Đón Hương", text: "Chậm một nhịp thở, cảm nhận hương sen An Giang quyện trà xanh Lâm Đồng trước khi rót nước." },
        { title: "Giao Hoà · Pha Nguyên Búp", text: "Đặt nguyên búp vào ly, giữ dây túi lọc bên ngoài và rót 220 ml nước khoảng 85°C chậm quanh búp." },
        { title: "Tĩnh Đợi · Ủ Trà Nghe Chuyện", text: "Đếm ngược 3 phút ngắm cánh sen bung mở trong nước ấm và lắng nghe audio chuyện Việt." },
        { title: "Thưởng Vị · Lưu Dư Âm", text: "Thưởng vị trà thanh ngọt, ghi nhận thức đáng nhớ nhất, tra cứu nguồn gốc lô và gửi phản hồi." },
      ],
      culturalNote:
        "Liên Trà Hoà Thức đưa hoa sen từ biểu tượng thị giác thành sáu thức tương tác có trình tự, nơi công nghệ QR đồng hành từ lúc mở hộp mà không lấn át cảm quan vật lý.",
      materialNotes: [
        { title: "Búp sen sấy khô", text: "Búp sen An Giang sấy khô nguyên bông giữ trọn hình hài tự nhiên và hương sen dịu." },
        { title: "Trà xanh Lâm Đồng", text: "Định lượng vừa vặn giúp một lần pha có vị thanh mượt và dễ lặp lại." },
        { title: "Thẻ QR", text: "Mở hướng dẫn, câu chuyện ngắn và kênh phản hồi." },
      ],
    },
    classic: {
      name: "Senova Classic",
      role: "Giữ",
      eyebrow: "Giữ / Nghi thức hằng ngày",
      tagline: "Giữ hương sen trong nhịp sống mỗi ngày.",
      description:
        "Dòng trà hương sen nền tảng, được trình bày trong hình thức thuận tiện để pha và thưởng thức thường xuyên.",
      shortDescription: "Nhịp trà hằng ngày, gọn, rõ và dễ lặp lại.",
      priceLabel: "Liên hệ để nhận giá dự kiến",
      availability: "Mở danh sách đặt trước theo lô nhỏ",
      image: "/assets/products/classic-pack-optimized.jpg",
      heroAlt: "Hộp trà hương sen Senova Classic",
      primaryAction: { label: "Mở trải nghiệm Classic", href: "/experience/classic" },
      secondaryAction: { label: "Đặt trước Classic", href: "/order-request?product=classic" },
      variants: [
        { id: "daily-box", label: "Hộp 12 gói", note: "Nhịp thưởng trà hằng ngày" },
        { id: "trial-set", label: "Bộ thử 3 gói", note: "Dành cho lần chạm đầu tiên" },
      ],
      includedItems: ["Trà hương sen định lượng", "Thẻ hướng dẫn pha", "Bao bì giấy mỹ thuật có niêm phong"],
      dimensions: "Hộp 12 x 8 x 5 cm, phù hợp kệ trà hoặc bàn làm việc.",
      brewingNotes: ["Dùng 180 ml nước nóng", "Chờ 4-5 phút", "Thưởng thức khi hương sen vừa mở"],
      giftOptions: ["Thêm thiệp lời nhắn", "Gói giấy lụa", "Lên lịch giao theo ngày"],
      highlights: [
        "Phần trà được định lượng cho một lần pha",
        "Thao tác sử dụng gọn và dễ hình thành thói quen",
        "Hương sen được đặt trong trải nghiệm chậm, không cầu kỳ",
      ],
      suitableFor: ["Sử dụng hằng ngày", "Khoảng nghỉ tại nhà", "Người mới tiếp cận trà hương sen"],
      experienceSteps: [
        { title: "Mở gói", text: "Lấy một phần trà đã định lượng, giữ thao tác gọn và sạch." },
        { title: "Pha trà", text: "Đặt phần trà vào chén và thực hiện theo hướng dẫn trên bao bì." },
        { title: "Giữ một khoảng chậm", text: "Dành thời gian để hương sen và vị trà dần hiện ra." },
      ],
      culturalNote:
        "Classic giữ trà hương sen ở vị trí nền tảng: dễ dùng, dễ lặp lại, không cần trình diễn.",
      materialNotes: [
        { title: "Trà hương sen", text: "Được giữ trong phần dùng vừa đủ cho một lần pha." },
        { title: "Bao bì giấy", text: "Tạo cảm giác thân thiện với nhịp dùng hằng ngày." },
        { title: "Hướng dẫn ngắn", text: "Giúp người mới bắt đầu không cần đoán tỷ lệ pha." },
      ],
    },
    "gift-set": {
      name: "Senova Gift Set",
      role: "Trao",
      eyebrow: "Trao / Quà tặng văn hóa",
      tagline: "Trao hương sen, gửi một lời trân trọng.",
      description:
        "Bộ quà kết hợp trà hương sen, Petal Pack, hướng dẫn pha và thẻ câu chuyện trong một trình tự trao tặng thống nhất.",
      shortDescription: "Cấu hình quà tặng có sản phẩm, lời nhắn, thẻ câu chuyện và nghi thức mở hộp.",
      priceLabel: "Báo giá theo cấu hình quà tặng",
      availability: "Nhận tư vấn corporate và seasonal gifting",
      image: "/assets/products/gift-set-optimized.jpg",
      heroAlt: "Bộ quà trà sen Senova Gift Set",
      primaryAction: { label: "Đăng ký nhận thông tin", href: "/order-request?product=gift-set" },
      secondaryAction: { label: "Liên hệ tư vấn", href: "/contact?topic=gift-set" },
      variants: [
        { id: "gift-personal", label: "Personal Gift Set", note: "Quà tặng cá nhân" },
        { id: "gift-corporate", label: "Corporate Edition", note: "Cấu hình cho đối tác và sự kiện" },
      ],
      includedItems: ["Senova Classic", "Senova Petal Pack", "Thẻ câu chuyện", "Hộp quà có lời nhắn"],
      dimensions: "Hộp quà 28 x 20 x 9 cm, có thể điều chỉnh theo cấu hình doanh nghiệp.",
      brewingNotes: ["Bắt đầu bằng lời nhắn", "Chọn Classic hoặc Petal Pack", "Dùng QR để tiếp tục câu chuyện"],
      giftOptions: ["Đóng dấu logo đối tác", "Thiệp song ngữ", "Giao nhiều địa chỉ", "Phiên bản theo mùa"],
      highlights: [
        "Kết hợp sản phẩm, trải nghiệm và nội dung văn hóa",
        "Có thể điều chỉnh lời nhắn và QR theo dịp trao tặng",
        "Phù hợp với quà tri ân, đối tác và sự kiện",
      ],
      suitableFor: ["Quà tri ân", "Quà lưu niệm", "Quà đối tác", "Phiên bản theo mùa"],
      experienceSteps: [
        { title: "Mở hộp", text: "Tiếp cận từng thành phần theo một trình tự rõ ràng." },
        { title: "Đọc lời nhắn", text: "Nhận biết dụng ý của người trao và câu chuyện đi cùng món quà." },
        { title: "Chọn trải nghiệm", text: "Bắt đầu với Classic hoặc Petal Pack tùy nhịp thưởng trà." },
        { title: "Tiếp tục câu chuyện", text: "Dùng thẻ hoặc QR để đọc thêm và chia sẻ lại ý nghĩa món quà." },
      ],
      culturalNote:
        "Gift Set đặt trọng tâm vào sự chuẩn bị: lời nhắn, trình tự mở hộp và cách câu chuyện được gửi tiếp.",
      materialNotes: [
        { title: "Hộp quà", text: "Giữ sản phẩm theo trình tự mở hộp có chủ ý." },
        { title: "Thẻ câu chuyện", text: "Đưa người nhận vào bối cảnh trước khi pha trà." },
        { title: "Cấu hình linh hoạt", text: "Phù hợp cá nhân, đối tác hoặc mùa lễ tặng quà." },
      ],
    },
  },
  en: {
    "petal-pack": {
      name: "Senova Petal Pack",
      role: "Signature",
      eyebrow: "Open / Signature experience",
      tagline: "A lotus bud for one brew.",
      description:
        "A single-brew Lam Dong green tea portion in a filter sachet, nestled inside a whole dried An Giang lotus bud.",
      shortDescription:
        "Senova's signature product, turning tea brewing into a moment of opening, noticing aroma and tasting.",
      priceLabel: "From VND 480,000",
      availability: "Trial batch PP-2601-A is open for inquiry",
      image: "/assets/products/petal-pack-optimized.jpg",
      heroAlt: "Senova Petal Pack whole dried lotus bud with portioned tea inside",
      primaryAction: { label: "Begin Liên Trà Hoà Thức", href: "/experience/petal-pack" },
      secondaryAction: { label: "Pre-order Petal Pack", href: "/order-request?product=petal-pack" },
      variants: [
        { id: "petal-single", label: "Set of 6 Petal Packs", note: "Personal tasting" },
        { id: "petal-hosting", label: "Set of 18 Petal Packs", note: "For tasting sessions and booths" },
      ],
      includedItems: ["Whole dried lotus bud Petal Pack", "Single-cup Lam Dong green tea filter", "QR card unlocking Liên Trà Hoà Thức & provenance", "Six-movement ritual guide"],
      dimensions: "Each Petal Pack is protected in its own tray, 18 x 12 x 7 cm box.",
      brewingNotes: ["Scan QR upon unboxing · Part outer petals slightly", "Giao Hoà: Brew whole bud in 220 ml water at ~85°C", "Tĩnh Đợi: Steep 3 minutes with audio story before Thưởng Vị"],
      giftOptions: ["Personalized card", "QR message", "Individually wrapped guest pieces"],
      highlights: [
        "One Lam Dong green tea portion corresponds to one calibrated brew",
        "The whole dried An Giang lotus bud anchors Liên Trà Hoà Thức",
        "Scan QR right upon unboxing for 6-movement guidance and a 3-minute narrated steep",
        "Closes the loop from tactile sensory ritual to batch provenance and reflection",
      ],
      suitableFor: ["Product tasting", "Experience booths", "Small story-led gifts", "Design and tea ritual audiences"],
      experienceSteps: [
        { title: "Tĩnh Quan · Still Gaze", text: "Scan QR upon unboxing, admire the whole dried lotus bud and hold gently at its base." },
        { title: "Khai Liên · Petal Unfolding", text: "Create a small opening between the outer petals without detaching petals or removing the tea bag." },
        { title: "Tức Hương · First Breath", text: "Slow one breath to inhale An Giang lotus and Lam Dong green tea before water touches the bud." },
        { title: "Giao Hoà · Harmonious Infusion", text: "Place the whole bud in a cup, keep the string outside, and slowly pour 220 ml water at ~85°C." },
        { title: "Tĩnh Đợi · Quiet Steep & Story", text: "Count down 3 minutes watching the petals bloom while listening to the Vietnamese audio story." },
        { title: "Thưởng Vị · Savour & Resonance", text: "Savour the luminous liquor, record your favourite movement, inspect provenance and share feedback." },
      ],
      culturalNote:
        "Liên Trà Hoà Thức turns the lotus from surface ornament into six intentional movements, accompanied from unboxing by QR guidance without overshadowing the physical tea.",
      materialNotes: [
        { title: "Whole dried lotus bud", text: "Whole dried An Giang lotus bud preserving natural blossom geometry and aroma." },
        { title: "Lam Dong green tea", text: "Makes each brew silky, clear, repeatable and easy to guide." },
        { title: "QR card", text: "Opens guidance, a short story and feedback." },
      ],
    },
    classic: {
      name: "Senova Classic",
      role: "Daily Ritual",
      eyebrow: "Keep / Everyday ritual",
      tagline: "Keep lotus tea within the rhythm of every day.",
      description: "The foundational lotus tea line, presented in an easy format for regular brewing.",
      shortDescription: "A compact, repeatable daily tea rhythm.",
      priceLabel: "From VND 320,000",
      availability: "Small-batch preorder list open",
      image: "/assets/products/classic-pack-optimized.jpg",
      heroAlt: "Senova Classic lotus tea box",
      primaryAction: { label: "Open the Classic experience", href: "/experience/classic" },
      secondaryAction: { label: "Pre-order Classic", href: "/order-request?product=classic" },
      variants: [
        { id: "daily-box", label: "Box of 12 sachets", note: "Everyday tea rhythm" },
        { id: "trial-set", label: "3-sachet trial set", note: "For the first touchpoint" },
      ],
      includedItems: ["Portioned lotus tea", "Brewing guide card", "Sealed fine-paper packaging"],
      dimensions: "12 x 8 x 5 cm box, suitable for a tea shelf or desk.",
      brewingNotes: ["Use 180 ml hot water", "Steep for 4-5 minutes", "Enjoy as the lotus note opens"],
      giftOptions: ["Add a message card", "Tissue wrapping", "Schedule delivery by date"],
      highlights: [
        "Tea is portioned for one brew",
        "The routine is compact and easy to repeat",
        "Lotus aroma is framed as a slow, unfussy tasting moment",
      ],
      suitableFor: ["Daily use", "Quiet breaks at home", "Newcomers to lotus tea"],
      experienceSteps: [
        { title: "Open", text: "Take one portioned tea sachet and keep the gesture clean." },
        { title: "Brew", text: "Place the tea in a cup and follow the package guide." },
        { title: "Hold the pause", text: "Give the lotus aroma and tea body time to unfold." },
      ],
      culturalNote:
        "Classic keeps lotus tea in a foundational place: approachable, repeatable and not theatrical.",
      materialNotes: [
        { title: "Lotus tea", text: "Held in a portion sized for one brew." },
        { title: "Paper packaging", text: "Keeps the line close to daily use." },
        { title: "Short guide", text: "Helps new clients brew without guessing ratios." },
      ],
    },
    "gift-set": {
      name: "Senova Gift Set",
      role: "Cultural Gifting",
      eyebrow: "Give / Cultural gifting",
      tagline: "Give lotus aroma as a prepared message.",
      description:
        "A gifting configuration that combines lotus tea, Petal Pack, brewing guidance and a story card.",
      shortDescription: "A gift configuration with product, message, story card and unboxing sequence.",
      priceLabel: "Quote by gifting configuration",
      availability: "Corporate and seasonal gifting consultation open",
      image: "/assets/products/gift-set-optimized.jpg",
      heroAlt: "Senova Gift Set lotus tea gift box",
      primaryAction: { label: "Register interest", href: "/order-request?product=gift-set" },
      secondaryAction: { label: "Contact concierge", href: "/contact?topic=gift-set" },
      variants: [
        { id: "gift-personal", label: "Personal Gift Set", note: "Personal gifting" },
        { id: "gift-corporate", label: "Corporate Edition", note: "For partners and events" },
      ],
      includedItems: ["Senova Classic", "Senova Petal Pack", "Story card", "Gift box with message"],
      dimensions: "28 x 20 x 9 cm gift box, adjustable for corporate configurations.",
      brewingNotes: ["Begin with the message", "Choose Classic or Petal Pack", "Use QR to continue the story"],
      giftOptions: ["Partner logo seal", "Bilingual card", "Multi-address delivery", "Seasonal edition"],
      highlights: [
        "Combines product, experience and cultural content",
        "Message and QR content can adapt by occasion",
        "Suitable for appreciation, partner and event gifting",
      ],
      suitableFor: ["Appreciation gifts", "Keepsakes", "Partner gifts", "Seasonal editions"],
      experienceSteps: [
        { title: "Open the box", text: "Approach each component in a clear order." },
        { title: "Read the message", text: "Understand the sender's intent and the story carried with the gift." },
        { title: "Choose the experience", text: "Begin with Classic or Petal Pack depending on the tea moment." },
        { title: "Continue the story", text: "Use the card or QR to read more and share the meaning onward." },
      ],
      culturalNote:
        "Gift Set centers preparation: message, unboxing order and the way a story is carried forward.",
      materialNotes: [
        { title: "Gift box", text: "Holds the products in an intentional opening sequence." },
        { title: "Story card", text: "Gives the recipient context before brewing." },
        { title: "Flexible configuration", text: "Works for personal, partner or seasonal gifting." },
      ],
    },
  },
};

export const orderedLuxuryProducts: ProductId[] = ["petal-pack", "classic", "gift-set"];
