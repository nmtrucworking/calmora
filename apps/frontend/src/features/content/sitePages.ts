export type SeoContent = {
  title: string;
  description: string;
  image?: string;
  robots?: string;
};

export type InfoBlock = {
  label?: string;
  title: string;
  text: string;
  image?: string;
  imageAlt?: string;
  iconName?: "eye" | "sparkles" | "flame" | "clock" | "droplets" | "sun" | "feather" | "leaf" | "compass" | "shield" | "flower" | "gift" | "heart" | "check";
  tag?: string;
  detail?: string;
};

export type StandardPageContent = {
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  blocks: InfoBlock[];
  cta?: {
    title: string;
    text: string;
    primary: { label: string; href: string };
    secondary?: { label: string; href: string };
  };
  seo: SeoContent;
};

export const canonicalBaseUrl = "https://senova.vn";

export const pageSeo: Record<string, SeoContent> = {
  "/": {
    title: "Senova — Trà sen trải nghiệm | by Calmora",
    description:
      "Senova là dự án trà sen trải nghiệm do Calmora phát triển, kết nối sản phẩm, nghi thức và câu chuyện Việt.",
  },
  "/about": {
    title: "Thương hiệu Calmora | Senova",
    description:
      "Calmora là thương hiệu khởi tạo Senova, phát triển trà hương sen Việt qua sản phẩm, trải nghiệm và câu chuyện được thiết kế cho đời sống hiện đại.",
  },
  "/team": {
    title: "Đội ngũ Calmora | Senova",
    description:
      "Đội ngũ liên ngành phát triển Senova với năng lực công nghệ và dữ liệu, quản trị kinh doanh, dược, văn hóa và phát triển bền vững.",
  },
  "/story": {
    title: "Câu chuyện | Senova by Calmora",
    description:
      "Một cánh sen mở ra câu chuyện Việt qua mạch kể Giữ - Mở - Trao của Senova.",
  },
  "/products": {
    title: "Sản phẩm | Senova by Calmora",
    description:
      "Khám phá Senova Classic, Senova Petal Pack và Senova Gift Set trong cùng một hệ trải nghiệm trà sen.",
  },
  "/experience/classic": {
    title: "Senova Classic QR | Giữ một khoảng lặng mỗi ngày",
    description:
      "Trang QR Senova Classic với câu chuyện văn hóa, hướng dẫn pha trà hằng ngày và phản hồi follow-up theo SKU hoặc mã lô.",
  },
  "/experience/petal-pack": {
    title: "Senova Petal Pack QR | Mở một cánh sen",
    description:
      "Trang QR Senova Petal Pack với câu chuyện mở cánh sen, hướng dẫn trải nghiệm giác quan và phản hồi follow-up theo SKU hoặc mã lô.",
  },
  "/experience/gift-set": {
    title: "Senova Gift Set QR | Một món quà có câu chuyện",
    description:
      "Trang QR Senova Gift Set dành cho người nhận quà, kết nối câu chuyện Giữ - Mở - Trao, hướng dẫn bắt đầu và phản hồi follow-up.",
  },
  "/ritual": {
    title: "Liên Trà Hoà Thức — Nghi thức thưởng trà | Senova by Calmora",
    description:
      "Liên Trà Hoà Thức: hành trình sáu thức Tĩnh Quan, Khai Liên, Tức Hương, Giao Hoà, Tĩnh Đợi và Thưởng Vị kết nối vật lý và không gian số của Senova.",
  },
  "/seasonal": {
    title: "Mùa sen | Calmora",
    description:
      "Không gian nội dung theo mùa của Senova, nơi hương sen, ký ức và câu chuyện gặp nhau.",
  },
  "/reorder": {
    title: "Đăng ký mẫu thử Senova | Calmora",
    description:
      "Đăng ký quan tâm mẫu thử và góp phản hồi validation cho Senova Petal Pack, Senova Gift Set.",
  },
  "/pre-order": {
    title: "Đăng ký mẫu thử Senova | Calmora",
    description:
      "Đăng ký quan tâm mẫu thử và góp phản hồi validation cho Senova Petal Pack, Senova Gift Set.",
  },
  "/order-request": {
    title: "Yêu cầu đặt trước | Senova by Calmora",
    description:
      "Chọn cấu hình và gửi yêu cầu đặt trước để Senova xác nhận qua email và Zalo trong 1–2 ngày làm việc.",
  },
  "/order-request/success": {
    title: "Đã ghi nhận yêu cầu | Senova by Calmora",
    description: "Senova đã ghi nhận yêu cầu và sẽ liên hệ để xác nhận trước khi chuyển khoản.",
    robots: "noindex,follow",
  },
  "/contact": {
    title: "Liên hệ | Senova by Calmora",
    description:
      "Liên hệ Calmora về sản phẩm Senova, mẫu thử, sự kiện, phân phối hoặc hợp tác thương hiệu.",
  },
  "/partners": {
    title: "Hợp tác | Senova by Calmora",
    description:
      "Kết nối với Calmora cho hợp tác nguyên liệu, sản xuất, phân phối và trải nghiệm thương hiệu Senova.",
  },
  "/thank-you": {
    title: "Senova đã ghi nhận thông tin | Calmora",
    description: "Cảm ơn bạn đã gửi thông tin cho Senova.",
    robots: "noindex,follow",
  },
  "/privacy": {
    title: "Chính sách dữ liệu | Senova by Calmora",
    description: "Cách Senova thu thập, sử dụng và lưu trữ dữ liệu biểu mẫu.",
  },
  "/terms": {
    title: "Điều khoản sử dụng | Senova by Calmora",
    description: "Điều khoản sử dụng website giới thiệu và thử nghiệm sản phẩm Senova.",
  },
  "/collections": {
    title: "Collections Senova | Calmora",
    description: "Cac bo suu tap Senova theo ritual, gifting va concierge preorder.",
  },
  "/collections/signature": {
    title: "Signature Collection Senova | Calmora",
    description: "Classic, Petal Pack va Gift Set trong mot hanh trinh Giu - Mo - Trao.",
  },
  "/collections/gifting": {
    title: "Gifting Collection Senova | Calmora",
    description: "Qua tang Senova co loi nhan, QR, bao bi va lich giao qua concierge.",
  },
  "/collections/daily-ritual": {
    title: "Daily Ritual Collection Senova | Calmora",
    description: "Nhung cau hinh Senova cho khoang lang thuong tra hang ngay.",
  },
  "/search": {
    title: "Tim kiem Senova | Calmora",
    description: "Tim san pham, gift edit va ritual phu hop trong he sinh thai Senova.",
  },
  "/wishlist": {
    title: "Wishlist Senova | Calmora",
    description: "Luu lai nhung cau hinh san pham Senova dang duoc quan tam.",
    robots: "noindex,follow",
  },
  "/bag": {
    title: "Inquiry Bag Senova | Calmora",
    description: "Gio yeu cau san pham Senova truoc khi concierge xac nhan.",
    robots: "noindex,follow",
  },
  "/checkout": {
    title: "Concierge Checkout Senova | Calmora",
    description: "Gui yeu cau dat truoc, qua tang hoac tasting cho concierge Senova.",
    robots: "noindex,follow",
  },
  "/checkout/thank-you": {
    title: "Senova da ghi nhan inquiry | Calmora",
    description: "Concierge Senova da ghi nhan yeu cau va se phan hoi.",
    robots: "noindex,follow",
  },
  "/gifting": {
    title: "Quà tặng | Senova by Calmora",
    description: "Qua tang tra sen cao cap voi loi nhan, bao bi va lich giao duoc concierge xac nhan.",
  },
  "/corporate-gifting": {
    title: "Corporate Gifting Senova | Calmora",
    description: "Qua tang doi tac Senova voi cau hinh so luong, ca nhan hoa va concierge review.",
  },
  "/concierge": {
    title: "Concierge Senova | Calmora",
    description: "Tu van san pham, gift set, tasting va preorder Senova qua concierge.",
  },
  "/private-tasting": {
    title: "Private Tasting Senova | Calmora",
    description: "Dat lich tasting rieng cho Senova Classic, Petal Pack va Gift Set.",
  },
  "/shipping": {
    title: "Giao hàng | Senova by Calmora",
    description: "Thong tin giao hang va dieu kien bao quan san pham Senova.",
  },
  "/returns": {
    title: "Đổi trả | Senova by Calmora",
    description: "Chinh sach doi tra mock cho giai doan concierge preorder Senova.",
  },
  "/faq": {
    title: "FAQ Senova | Calmora",
    description: "Cau hoi thuong gap ve preorder, gifting, QR va private tasting Senova.",
  },
  "/care": {
    title: "Cham soc san pham Senova | Calmora",
    description: "Huong dan bao quan, pha tra va cham soc Gift Set Senova.",
  },
  "/account": {
    title: "Tai khoan Senova | Calmora",
    description: "Ho so khach hang mock cho wishlist va inquiry Senova.",
    robots: "noindex,follow",
  },
  "/account/orders": {
    title: "Inquiry history Senova | Calmora",
    description: "Trang thai cac yeu cau concierge Senova.",
    robots: "noindex,follow",
  },
  "/account/wishlist": {
    title: "Wishlist tai khoan Senova | Calmora",
    description: "San pham Senova da luu trong tai khoan mock.",
    robots: "noindex,follow",
  },
  "/order-status": {
    title: "Theo doi yeu cau Senova | Calmora",
    description: "Tra cuu trang thai inquiry Senova bang ma mau.",
    robots: "noindex,follow",
  },
  "/journal": {
    title: "Journal Senova | Calmora",
    description: "Editorial notes ve tra sen, gifting va seasonal ritual cua Senova.",
  },
  "/journal/gift-language": {
    title: "Gift Language | Senova Journal",
    description: "Mot ghi chu ve ngon ngu qua tang cao cap cua Senova.",
  },
  "/journal/petal-ritual": {
    title: "Petal Ritual | Senova Journal",
    description: "Vi sao thao tac mo canh la mot phan cua trai nghiem Petal Pack.",
  },
  "/journal/seasonal-lotus": {
    title: "Seasonal Lotus | Senova Journal",
    description: "Mua sen nhu mot nguyen tac bien tap cho Senova.",
  },
  "/404": {
    title: "Không tìm thấy trang | Senova by Calmora",
    description: "Đường dẫn có thể đã thay đổi hoặc không tồn tại.",
    robots: "noindex,follow",
  },
};

export const standardPages: Record<string, StandardPageContent> = {
  "/ritual": {
    path: "/ritual",
    eyebrow: "Liên Trà Hoà Thức · Nghi thức Senova",
    title: "Tĩnh Quan — Khai Liên — Tức Hương — Giao Hoà — Tĩnh Đợi — Thưởng Vị.",
    description:
      "Nghi thức thưởng trà đương đại gồm sáu thức do Senova thiết kế theo tinh thần 'Sen trà giao hoà, chuyện Việt ngân nga' — khởi mở bằng mã QR ngay khi mở hộp để dẫn dắt trọn vẹn năm giác quan và kết nối văn hoá số.",
    blocks: [
      {
        label: "01 / Thức I · Tĩnh Quan",
        title: "Ngắm dáng sen, chạm nét mộc (Khởi mở cùng QR)",
        text: "Quét mã QR ngay khi mở hộp để xác thực lô trà và bật không gian dẫn dắt. Lấy búp sen An Giang sấy khô nguyên bông khỏi lớp bao, quan sát sắc cánh tự nhiên và nâng nhẹ ở phần đáy búp.",
        image: "/assets/UX/petal-pack/touch.png",
        imageAlt: "Nâng nhẹ phần đáy búp sen sấy khô nguyên bông sau khi mở hộp và quét QR",
        iconName: "eye",
        tag: "Thị giác & Xúc giác · Khởi mở QR",
        detail: "Quét QR ngay khi mở hộp · Giữ nhẹ đáy búp, không bóp cánh",
      },
      {
        label: "02 / Thức II · Khai Liên",
        title: "Tách nhẹ cánh ngoài, đánh thức sen",
        text: "Mở nhẹ một khoảng thở giữa các lớp cánh sen ngoài để đánh thức hương mộc ẩn bên trong. Giữ nguyên cấu trúc búp sen, không tháo rời cánh và không lấy túi trà định lượng ra khỏi lòng búp.",
        image: "/assets/UX/petal-pack/open.png",
        imageAlt: "Tách nhẹ lớp cánh ngoài của búp sen sấy khô nguyên bông",
        iconName: "flower",
        tag: "Xúc giác · Tương tác vật lý",
        detail: "Tách nhẹ cánh ngoài · Giữ nguyên túi lọc trà trong lòng búp",
      },
      {
        label: "03 / Thức III · Tức Hương",
        title: "Chậm một nhịp thở, đón hương đầu",
        text: "Đưa búp sen lại gần và chậm lại một nhịp hơi thở. Cảm nhận làn hương thanh khiết của búp sen sấy khô An Giang quyện cùng trà xanh cao nguyên Lâm Đồng trước khi chạm nước, rồi ghi nhận sắc hương đầu tiên trên màn hình.",
        image: "/assets/UX/petal-pack/sense.png",
        imageAlt: "Đưa búp sen lại gần để thưởng hương sen và trà mộc trước khi pha",
        iconName: "feather",
        tag: "Khứu giác · Hương mộc tự nhiên",
        detail: "100% hương sen tự nhiên · Ghi nhận nốt hương đầu trên Web",
      },
      {
        label: "04 / Thức IV · Giao Hoà",
        title: "Rót chậm để sen và trà giao hoà",
        text: "Đặt nguyên búp sen (chứa 2 g trà xanh Lâm Đồng định lượng) vào ly hoặc ấm thuỷ tinh, giữ dây túi lọc bên ngoài. Rót chậm 220 ml nước ấm khoảng 85°C quanh búp để nước, hương sen và vị trà bắt đầu hoà quyện.",
        image: "/assets/UX/petal-pack/brew.png",
        imageAlt: "Rót chậm 220ml nước ấm 85°C quanh nguyên búp sen trong ly",
        iconName: "flame",
        tag: "Pha nguyên búp · 220 ml · ≈ 85°C",
        detail: "01 búp sen định lượng 2 g trà cho một lần pha chuẩn vị",
      },
      {
        label: "05 / Thức V · Tĩnh Đợi",
        title: "Để cánh sen nở cùng chuyện Việt ngân nga",
        text: "Kích hoạt bộ đếm ngược 3 phút trên Web. Trong lúc quan sát cánh sen dần bung mở và sắc nước chuyển vàng thanh, lắng nghe audio kể câu chuyện vùng nguyên liệu, nghệ nhân và bản sắc văn hoá Việt.",
        image: "/assets/UX/petal-pack/wait.png",
        imageAlt: "Chờ 3 phút ngắm cánh sen bung mở trong nước trà và lắng nghe audio kể chuyện",
        iconName: "clock",
        tag: "Nhận thức số · Ủ tĩnh 3 phút & Audio",
        detail: "Đồng hồ đếm ngược 3 phút kết hợp thuyết minh chuyện Việt",
      },
      {
        label: "06 / Thức VI · Thưởng Vị",
        title: "Sen trà viên mãn, lưu giữ dư âm",
        text: "Nhấp từng ngụm chậm rãi để cảm nhận vị trà xanh thanh mượt và hậu ngọt hương sen sâu lắng. Khép lại vòng trải nghiệm bằng việc lưu lại thức đáng nhớ nhất, tra cứu hồ sơ truy xuất nguồn gốc lô hoặc gửi phản hồi cho Senova.",
        image: "/assets/UX/petal-pack/enjoy.png",
        imageAlt: "Thưởng thức chén trà sen vàng thanh và kết nối truy xuất, phản hồi trên điện thoại",
        iconName: "droplets",
        tag: "Vị giác & Kết nối · Truy xuất & Phản hồi",
        detail: "Hậu vị ngọt thanh · Khép kín hành trình Vật lý ↔ Không gian số",
      },
    ],
    cta: {
      title: "Bước vào Liên Trà Hoà Thức theo nhịp sống của bạn",
      text: "Petal Pack mở trọn sáu thức giao hoà; Classic giữ hương sen cho nhịp thường nhật; Gift Set trao gửi trọn vẹn câu chuyện văn hoá.",
      primary: { label: "Khám phá bộ sản phẩm", href: "/products" },
      secondary: { label: "Mở Liên Trà Hoà Thức (QR)", href: "/experience/petal-pack" },
    },
    seo: pageSeo["/ritual"],
  },
  "/seasonal": {
    path: "/seasonal",
    eyebrow: "Mùa sen",
    title: "Những thời điểm để hương, ký ức và câu chuyện gặp nhau.",
    description:
      "Không gian nội dung theo mùa của Senova, nơi bối cảnh văn hóa được giới thiệu mà không biến địa danh thành nhãn trang trí cho sản phẩm.",
    blocks: [
      {
        label: "Bối cảnh · Mùa sen Tây Hồ",
        title: "Bình minh đầm Trị & Quảng Bá",
        text: "Mỗi năm, hoa sen Bách Diệp chỉ nở rộ từ tháng 5 đến tháng 7. Những bông sen trăm cánh được người chèo thuyền hái từ 4h30 sáng khi vừa hé nhụy, giữ trọn vẹn lớp gạo sen ngậm sương đêm.",
        image: "/assets/brand/about/calmora-material-hero-1440.webp",
        imageAlt: "Đầm sen Tây Hồ lúc bình minh",
        iconName: "sun",
        tag: "Tháng 5 – Tháng 7",
        detail: "Sen Bách Diệp trăm cánh thu hái lúc rạng đông",
      },
      {
        label: "Nghệ thuật · 7 lần ướp sấy",
        title: "Kỳ công chắt chiu từng hạt gạo sen",
        text: "Để tạo ra 1kg trà sen Senova, nghệ nhân cần từ 1.000 đến 1.400 bông hoa sen tươi. Trà và gạo sen được ủ đan xen qua 7 chu kỳ ướp và sấy lửa than củi thoang thoảng suốt gần một tháng.",
        image: "/assets/tea-ritual/step-2.png",
        imageAlt: "Nghệ nhân tách gạo sen thủ công",
        iconName: "sparkles",
        tag: "Di sản thủ công",
        detail: "1.000 – 1.400 bông sen cho 1kg trà thượng phẩm",
      },
      {
        label: "Ứng dụng · Trao gửi tao nhã",
        title: "Món quà văn hóa theo mùa",
        text: "Senova chuyển tải tinh hoa mùa sen vào những hộp quà sơn mài và bao bì lụa thủ công. Mỗi món quà trao đi là một lời chúc bình an và nhịp sống thư thái gửi tới người trân quý.",
        image: "/assets/products/gift-set-1440.webp",
        imageAlt: "Bộ quà tặng trà sen Senova cao cấp",
        iconName: "gift",
        tag: "Phiên bản giới hạn",
        detail: "Bao bì lụa và thiệp viết tay độc bản",
      },
    ],
    cta: {
      title: "Đưa mùa sen vào một trải nghiệm cụ thể",
      text: "Nếu bạn đang chuẩn bị sự kiện hoặc quà tặng theo mùa, Senova có thể cùng phát triển nội dung phù hợp.",
      primary: { label: "Liên hệ hợp tác", href: "/partners" },
      secondary: { label: "Xem Gift Set", href: "/products/gift-set" },
    },
    seo: pageSeo["/seasonal"],
  },
  "/privacy": {
    path: "/privacy",
    eyebrow: "Chính sách dữ liệu",
    title: "Dữ liệu được thu thập để phục vụ trải nghiệm Senova.",
    description:
      "Website chỉ yêu cầu các thông tin cần thiết cho phản hồi, đặt trước, liên hệ và hợp tác.",
    blocks: [
      {
        title: "Loại dữ liệu",
        text: "Biểu mẫu có thể thu thập tên, email, số điện thoại, sản phẩm quan tâm, nội dung phản hồi và nhu cầu liên hệ.",
      },
      {
        title: "Mục đích sử dụng",
        text: "Dữ liệu được dùng để phản hồi yêu cầu, cải tiến sản phẩm, tổng hợp nhu cầu và chuẩn bị kế hoạch thử nghiệm.",
      },
      {
        title: "Lưu trữ và quyền yêu cầu",
        text: "Bạn có thể yêu cầu cập nhật hoặc xóa dữ liệu bằng cách liên hệ hello@senova.vn. Senova không bán dữ liệu cá nhân.",
      },
      {
        title: "Dữ liệu khảo sát",
        text: "Phản hồi có thể được dùng ở dạng tổng hợp, không công khai thông tin cá nhân trên website.",
      },
    ],
    seo: pageSeo["/privacy"],
  },
  "/terms": {
    path: "/terms",
    eyebrow: "Điều khoản sử dụng",
    title: "Website phục vụ giới thiệu và thử nghiệm sản phẩm Senova.",
    description:
      "Các thông tin trên website có thể được cập nhật khi sản phẩm, nội dung và kế hoạch vận hành thay đổi.",
    blocks: [
      {
        title: "Tính chất nội dung",
        text: "Hình ảnh mockup và mô tả sản phẩm không mặc nhiên đại diện cho phiên bản thương mại cuối cùng.",
      },
      {
        title: "Đặt trước",
        text: "Thông tin đăng ký đặt trước giúp Senova đo lường nhu cầu và chưa phải giao dịch thanh toán.",
      },
      {
        title: "Tài sản thương hiệu",
        text: "Không sao chép logo, hình ảnh, nội dung hoặc tài sản thương hiệu Senova by Calmora khi chưa được chấp thuận.",
      },
      {
        title: "Nội dung bên thứ ba",
        text: "Website có thể dẫn đến nguồn ngoài trong tương lai; Senova không chịu trách nhiệm cho nội dung ngoài phạm vi vận hành của mình.",
      },
    ],
    seo: pageSeo["/terms"],
  },
};

export const thankYouMessages: Record<string, { title: string; text: string }> = {
  feedback: {
    title: "Cảm ơn bạn đã phản hồi.",
    text: "Những ghi nhận của bạn sẽ giúp Senova cải tiến sản phẩm và trải nghiệm trong các phiên bản tiếp theo.",
  },
  "pre-order": {
    title: "Yêu cầu của bạn đã được ghi nhận.",
    text: "Nhóm Senova sẽ liên hệ khi có thông tin phù hợp với sản phẩm đã chọn.",
  },
  "sample-interest": {
    title: "Phiếu quan tâm mẫu thử đã được ghi nhận.",
    text: "Nhóm Senova sẽ tổng hợp phản hồi ẩn danh cho Petal Pack / Gift Set và liên hệ khi có lịch mẫu thử phù hợp.",
  },
  contact: {
    title: "Nội dung liên hệ đã được gửi.",
    text: "Nhóm Senova dự kiến phản hồi trong 1-3 ngày làm việc.",
  },
  partners: {
    title: "Đề xuất hợp tác đã được ghi nhận.",
    text: "Calmora sẽ xem xét nội dung và phản hồi khi có hướng trao đổi phù hợp.",
  },
};
