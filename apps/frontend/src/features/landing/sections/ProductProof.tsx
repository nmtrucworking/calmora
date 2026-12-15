import { CheckCircle2, Clock3, FlaskConical } from "lucide-react";
import type { Language } from "@app/providers/LanguageContext";
import { useProductCatalog } from "@app/providers/ProductCatalogContext";
import { productTrustItems, trustStatusLabel } from "@features/content/trustContent";
import { EditorialSection } from "@shared/components/luxury/EditorialSection";
import { ProductStatement } from "@shared/components/luxury/ProductStatement";
import { ContentSourceBadge } from "@shared/components/ui/ContentSourceBadge";

const statusIcon = {
  confirmed: CheckCircle2,
  validating: FlaskConical,
  planned: Clock3,
};

export function ProductProof({ language }: { language: Language }) {
  const { products, isLoading } = useProductCatalog();
  const activeSlugs = new Set(
    products
      .filter((item) => item.status !== "draft" && item.status !== "archived")
      .map((item) => item.slug),
  );
  const visibleItems = isLoading
    ? productTrustItems
    : productTrustItems.filter((item) => activeSlugs.has(item.productId));

  if (!isLoading && visibleItems.length === 0) {
    return null;
  }

  const heading = language === "vi"
    ? { eyebrow: "Thông tin sản phẩm", title: "Điều đã xác nhận được tách khỏi điều đang hoàn thiện.", text: "Senova công bố trạng thái của từng thông tin để hình ảnh nguyên mẫu và định hướng thiết kế không bị hiểu như cam kết thương mại cuối cùng." }
    : { eyebrow: "Product information", title: "Confirmed facts are separated from work in progress.", text: "Senova states the status of each item so prototype imagery and design direction are not mistaken for final commercial claims." };

  return (
    <EditorialSection className="bg-[var(--page-bg)]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <ProductStatement {...heading} />
        <ContentSourceBadge mode="editorial-static" />
      </div>
      <div className="mt-7 grid grid-cols-3 gap-px border border-border bg-border max-[980px]:grid-cols-2 max-[640px]:grid-cols-1">
        {visibleItems.map((item) => {
          const Icon = statusIcon[item.status];
          return (
            <article key={item.id} className="bg-[var(--surface-paper)] p-5">
              <div className="flex items-center gap-2 text-accent-strong">
                <Icon aria-hidden="true" className="h-4 w-4" />
                <span className="text-[0.68rem] font-[700] uppercase tracking-[0.12em]">{trustStatusLabel[language][item.status]}</span>
              </div>
              <h3 className="mt-3 mb-0 text-[0.82rem] font-[650] text-text-muted">{item.label[language]}</h3>
              <p className="mt-1.5 mb-0 font-display text-[1.18rem] leading-[1.32] text-text">{item.value[language]}</p>
            </article>
          );
        })}
      </div>
    </EditorialSection>
  );
}
