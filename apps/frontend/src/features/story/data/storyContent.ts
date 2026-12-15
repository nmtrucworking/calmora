export type StoryStage = {
  label: string;
  title: string;
  text: string;
  image: string;
  iconName: "sprout" | "waves" | "flower" | "sparkles";
  tag: string;
  detail: string;
};

export type StoryTimelineItem = {
  step: string;
  role: string;
  title: string;
  tagline: string;
  text: string;
  image: string;
  href: string;
  iconName: "archive" | "package" | "gift";
};

export const storyContent = {
  vi: {
    kicker: "Câu chuyện Calmora · Giữ — Mở — Trao",
    eyebrow: "Câu chuyện văn hóa",
    title: "Một cánh sen mở ra chiều sâu văn hóa Việt.",
    description:
      "Từ lời mời thưởng trà đến hành trình Giữ — Mở — Trao, Senova đưa văn hóa sen và trà hương truyền thống vào một trải nghiệm đương đại tinh tế.",
    body:
      "Senova không nỗ lực tái hiện nguyên vẹn một nghi thức cổ xưa, cũng không gán ghép sản phẩm với địa danh đơn thuần. Chúng tôi kết nối những giá trị sống động: giữ lại nét hương mộc mạc quen thuộc, mở ra trải nghiệm xúc chạm mới mẻ và trao đi câu chuyện tri ân trang nhã.",
    lifecycleTitle: "Bốn chuyển động trong vòng đời sen",
    lifecycleSubtitle: "Cuộn trang để theo dõi hành trình chuyển mình từ bùn sâu đến chén trà sen ngát hương.",
    stages: [
      {
        label: "01 · Ủ mầm",
        title: "Khởi đầu trong lớp bùn sâu lắng.",
        text: "Sen khởi đầu ở nơi mắt người chưa thể chạm tới. Củ sen bám chặt vào tầng phù sa màu mỡ đầm Tây Hồ, gìn giữ ký ức mùa trước để chuẩn bị cho một vòng đời thuần khiết.",
        image: "/assets/brand/about/calmora-material-hero-720.webp",
        iconName: "sprout",
        tag: "Tiền xuân · Ủ dưỡng chất",
        detail: "Phù sa sông Hồng và nước hồ Tây lắng đọng dưỡng chất",
      },
      {
        label: "02 · Vươn lên",
        title: "Xuyên qua mặt nước tìm ánh bình minh.",
        text: "Thân sen bền bỉ vươn qua tầng nước mát lạnh, mang chất liệu cội rễ hướng về ánh sáng mặt trời — tựa như cách Senova đưa trà hương cổ truyền vào nhịp sống hiện đại.",
        image: "/assets/brand/about/calmora-process-01-720.webp",
        iconName: "waves",
        tag: "Tháng 4 – Tháng 5 · Vươn mình",
        detail: "Gió mát hồ Tây hun đúc sự dẻo dai của búp sen non",
      },
      {
        label: "03 · Nở",
        title: "Từng lớp cánh hé lộ hương thanh khiết.",
        text: "Hoa sen Bách Diệp trăm cánh bung nở lúc 4h30 sáng khi vừa chạm sương sớm. Từng hạt gạo sen trắng ngậm sương mai tỏa hương thơm tinh khiết nhất trần gian.",
        image: "/assets/tea-ritual/step-1.png",
        iconName: "flower",
        tag: "Tháng 6 – Tháng 7 · Mùa rộ",
        detail: "Thu hái khi cánh vừa chớm mở để giữ trọn vẹn hương gạo sen",
      },
      {
        label: "04 · Trao hạt",
        title: "Khép một mùa hoa để mở một ấm trà.",
        text: "Cánh hoa nhẹ rời, hương đọng trọn vẹn trong từng sợi trà sao sấy. Hương sen và câu chuyện văn hóa được trao tay, để vòng đời sen tiếp nối bất tận trong một chén trà ấm.",
        image: "/assets/UX/petal-pack/touch.png",
        iconName: "sparkles",
        tag: "Tháng 8 · Hòa quyện",
        detail: "Hương hoa sen sống mãi trong từng ấm trà tao nhã",
      },
    ] as StoryStage[],
    pillarTitle: "Ba trụ cột: Giữ — Mở — Trao",
    pillarSubtitle: "Mỗi tạo tác mang một sứ mệnh gìn giữ và lan tỏa nghệ thuật trà sen Việt.",
    pillars: [
      {
        step: "01",
        role: "Giữ",
        title: "Senova Classic",
        tagline: "Giữ nét hương quen cho nhịp sống hằng ngày",
        text: "Classic giữ vai trò nền tảng: dòng trà hương sen mộc mạc, gần gũi cho những buổi sớm tĩnh tại hoặc khoảnh khắc lắng lòng giữa ngày làm việc.",
        image: "/assets/products/classic-pack-720.webp",
        href: "/products/classic",
        iconName: "archive",
      },
      {
        step: "02",
        role: "Mở",
        title: "Senova Petal Pack",
        tagline: "Mở cánh sen, đánh thức trọn vẹn giác quan",
        text: "Petal Pack là tạo tác biểu tượng: biến việc pha trà thành chuỗi chuyển động xúc giác — nhìn hình, mở cánh, ngửi hương mộc và ngắm hoa bung nở.",
        image: "/assets/products/petal-pack-720.webp",
        href: "/products/petal-pack",
        iconName: "package",
      },
      {
        step: "03",
        role: "Trao",
        title: "Senova Gift Set",
        tagline: "Trao tấm lòng và câu chuyện văn hóa tao nhã",
        text: "Gift Set kết hợp trà thượng phẩm, bộ dụng cụ pha trà, thiệp giấy dó thủ công và hộp sơn mài — một món quà ngoại giao trang trọng và ấm áp.",
        image: "/assets/products/gift-set-720.webp",
        href: "/products/gift-set",
        iconName: "gift",
      },
    ] as StoryTimelineItem[],
  },
  en: {
    kicker: "Calmora story · Keep — Open — Share",
    eyebrow: "A cultural narrative",
    title: "A lotus petal unfolds Vietnamese heritage.",
    description:
      "From an invitation to tea to the Keep — Open — Share journey, Senova elevates traditional lotus tea into an authentic contemporary ritual.",
    body:
      "Senova does not seek to reenact an ancient court ritual in full, nor attach products to places for superficial prestige. We preserve living cultural values: keeping a familiar fragrance, opening a tactile sensory experience, and sharing thoughtful gratitude.",
    lifecycleTitle: "Four movements in the lotus life cycle",
    lifecycleSubtitle: "Scroll to observe the transformation from deep mud to a refined bowl of tea.",
    stages: [
      {
        label: "01 · Germinate",
        title: "Beginning in the deep stillness of mud.",
        text: "The lotus begins where eyes cannot see. Roots hold deep in West Lake sediment, gathering ancient memory to prepare for a pristine life cycle.",
        image: "/assets/brand/about/calmora-material-hero-720.webp",
        iconName: "sprout",
        tag: "Early Spring · Nourishment",
        detail: "Red River silt and West Lake minerals nourishing tender rhizomes",
      },
      {
        label: "02 · Rise",
        title: "Rising through clear waters toward dawn.",
        text: "The stem rises steadily through cool waters, carrying rooted essence toward the sun — just as Senova brings heritage tea into modern rhythms.",
        image: "/assets/brand/about/calmora-process-01-720.webp",
        iconName: "waves",
        tag: "April – May · Ascent",
        detail: "Cool lake breezes shaping the resilience of young lotus buds",
      },
      {
        label: "03 · Bloom",
        title: "Hundred petals unfurl in morning mist.",
        text: "Bach Diep lotus flowers open at 4:30 AM as dawn touches the morning dew. Pure white stamens release the most exquisite natural fragrance.",
        image: "/assets/tea-ritual/step-1.png",
        iconName: "flower",
        tag: "June – July · Peak Bloom",
        detail: "Hand-harvested at crack of dawn to preserve precious floral rice",
      },
      {
        label: "04 · Share seeds",
        title: "One season closes as tea awakens.",
        text: "Petals rest gently while aroma infuses tender highland green tea leaves. Heritage fragrance passes from hand to hand, continuing the eternal cycle in warm cups of tea.",
        image: "/assets/UX/petal-pack/touch.png",
        iconName: "sparkles",
        tag: "August · Infusion",
        detail: "Lotus fragrance preserved indefinitely in handcrafted tea",
      },
    ] as StoryStage[],
    pillarTitle: "Three Pillars: Keep — Open — Share",
    pillarSubtitle: "Each creation bears a distinct mission to honor and celebrate Vietnamese lotus tea culture.",
    pillars: [
      {
        step: "01",
        role: "Keep",
        title: "Senova Classic",
        tagline: "Preserving familiar fragrance for everyday rituals",
        text: "Classic serves as the cornerstone: an approachable, unadorned lotus tea designed for mindful mornings and quiet contemplation.",
        image: "/assets/products/classic-pack-720.webp",
        href: "/products/classic",
        iconName: "archive",
      },
      {
        step: "02",
        role: "Open",
        title: "Senova Petal Pack",
        tagline: "Unfolding petals, awakening every sense",
        text: "Petal Pack is the signature creation: transforming tea brewing into tactile ceremony — admiring form, parting petals, inhaling scent, and tasting amber liquor.",
        image: "/assets/products/petal-pack-720.webp",
        href: "/products/petal-pack",
        iconName: "package",
      },
      {
        step: "03",
        role: "Share",
        title: "Senova Gift Set",
        tagline: "Sharing heartfelt cultural stories with esteemed recipients",
        text: "Gift Set unites premium tea, artisanal accoutrements, handmade Do paper cards, and lacquer presentation — a sophisticated cultural offering.",
        image: "/assets/products/gift-set-720.webp",
        href: "/products/gift-set",
        iconName: "gift",
      },
    ] as StoryTimelineItem[],
  },
};
