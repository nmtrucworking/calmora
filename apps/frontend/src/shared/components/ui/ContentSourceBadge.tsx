import { Database, FileEdit, Layers } from "lucide-react";
import { useLanguage } from "@app/providers/LanguageContext";
import { cx } from "@shared/utils/classNames";

export type ContentSourceMode = "admin-live" | "mock-fallback" | "editorial-static" | "hybrid-product";

type ContentSourceBadgeProps = {
  mode: ContentSourceMode;
  inverse?: boolean;
  className?: string;
};

const LABELS: Record<
  "vi" | "en",
  Record<ContentSourceMode, { short: string; title: string }>
> = {
  vi: {
    "admin-live": {
      short: "Đồng bộ Admin",
      title: "Dữ liệu sản phẩm đang đồng bộ trực tiếp từ hệ thống Quản trị (/admin/products). Chuyển về Nháp sẽ ẩn ngay trên trang công khai.",
    },
    "mock-fallback": {
      short: "Dữ liệu mẫu (Mock)",
      title: "Đang hiển thị dữ liệu mẫu cục bộ do chưa kết nối hoặc không tải được API danh mục.",
    },
    "editorial-static": {
      short: "Nội dung biên tập mẫu",
      title: "Khối nội dung biên tập cố định trên giao diện (chưa tách trường chỉnh sửa riêng trong Admin).",
    },
    "hybrid-product": {
      short: "Admin + Biên tập mẫu",
      title: "Thông tin định danh, giá, biến thể & trạng thái đồng bộ từ Admin; phần mô tả chuyên sâu dùng khung biên tập mẫu.",
    },
  },
  en: {
    "admin-live": {
      short: "Admin Live",
      title: "Product data is synced live from Admin (/admin/products). Moving to Draft hides it immediately.",
    },
    "mock-fallback": {
      short: "Local Mock Data",
      title: "Rendering local seed mock data because the catalog API is unconfigured or unreachable.",
    },
    "editorial-static": {
      short: "Editorial Template",
      title: "Static frontend editorial content block (not yet managed via dedicated Admin fields).",
    },
    "hybrid-product": {
      short: "Admin + Editorial",
      title: "Core identity, pricing, variants & publish status sync from Admin; extended notes use editorial templates.",
    },
  },
};

export function ContentSourceBadge({ mode, inverse = false, className }: ContentSourceBadgeProps) {
  const { language } = useLanguage();
  const copy = LABELS[language][mode];

  const Icon =
    mode === "admin-live"
      ? Database
      : mode === "editorial-static"
        ? FileEdit
        : Layers;

  const dotClass =
    mode === "admin-live"
      ? "bg-emerald-500"
      : mode === "mock-fallback"
        ? "bg-amber-500"
        : "bg-accent-gold";

  return (
    <span
      title={copy.title}
      data-content-source={mode}
      className={cx(
        "inline-flex w-fit items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[0.62rem] font-[700] uppercase tracking-[0.12em] select-none",
        inverse
          ? "border-[rgba(248,223,147,0.32)] bg-[rgba(7,17,15,0.68)] text-[rgba(255,250,240,0.88)]"
          : mode === "admin-live"
            ? "border-emerald-800/25 bg-emerald-950/[0.05] text-primary-strong"
            : mode === "mock-fallback"
              ? "border-amber-700/35 bg-amber-500/10 text-amber-900"
              : "border-border-strong bg-[rgba(175,149,88,0.1)] text-text-muted",
        className,
      )}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full shrink-0", dotClass)} aria-hidden="true" />
      <Icon className="h-2.5 w-2.5 shrink-0 opacity-80" aria-hidden="true" />
      <span>{copy.short}</span>
    </span>
  );
}
