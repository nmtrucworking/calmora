/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ProductId } from "@features/products/data/products";
import { products as fixtureProducts } from "@features/products/data/products";
import { canUseDevFixtures, hasApiBaseUrl } from "@shared/api/config";
import { fetchProductForSelection } from "@shared/api/products";

export type InquiryBagItem = {
  productId: ProductId;
  quantity: number;
  variantId?: string;
  giftMessage?: string;
  deliveryPreference?: string;
};

export type CheckoutInquiryPayload = {
  name: string;
  email: string;
  phone: string;
  intent: string;
  deliveryPreference: string;
  giftMessage: string;
  notes: string;
};

type InquiryBagContextType = {
  items: InquiryBagItem[];
  itemCount: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<InquiryBagItem, "quantity"> & { quantity?: number }) => void;
  updateItem: (productId: ProductId, updates: Partial<InquiryBagItem>) => void;
  removeItem: (productId: ProductId) => void;
  updateLine: (productId: ProductId, variantId: string | undefined, updates: Partial<InquiryBagItem>) => void;
  removeLine: (productId: ProductId, variantId: string | undefined) => void;
  clearBag: () => void;
  addItemValidated: (item: Omit<InquiryBagItem, "quantity"> & { quantity?: number }) => Promise<boolean>;
  pendingAdd: boolean;
  addedItem: { productName: string; variantName: string; quantity: number } | null;
  addError: string;
  dismissAddNotice: () => void;
};

const storageKey = "senova.inquiryBag";
const InquiryBagContext = createContext<InquiryBagContextType | undefined>(undefined);

function readStoredBag() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is InquiryBagItem =>
      Boolean(item && typeof item === "object" &&
        ["classic", "petal-pack", "gift-set"].includes(item.productId) &&
        Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 1000 &&
        (item.variantId === undefined || typeof item.variantId === "string")),
    );
  } catch {
    return [];
  }
}

export function InquiryBagProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<InquiryBagItem[]>(() => readStoredBag());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [pendingAdd, setPendingAdd] = useState(false);
  const pendingAddRef = useRef(false);
  const itemsRef = useRef(items);
  const [addedItem, setAddedItem] = useState<InquiryBagContextType["addedItem"]>(null);
  const [addError, setAddError] = useState("");

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => {
    setIsCartOpen(false);
    setAddedItem(null);
    setAddError("");
  }, []);
  const toggleCart = useCallback(() => setIsCartOpen((prev) => !prev), []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
    itemsRef.current = items;
  }, [items]);

  const addItem = useCallback<InquiryBagContextType["addItem"]>((item) => {
    setItems((current) => {
      const existing = current.find((entry) => entry.productId === item.productId && entry.variantId === item.variantId);
      if (existing) {
        return current.map((entry) =>
          entry.productId === item.productId && entry.variantId === item.variantId
            ? {
                ...entry,
                quantity: Math.min(1000, Math.max(1, entry.quantity + (item.quantity ?? 1))),
                variantId: item.variantId ?? entry.variantId,
              }
            : entry,
        );
      }

      return [...current, { ...item, quantity: Math.min(1000, Math.max(1, item.quantity ?? 1)) }];
    });
  }, []);

  const updateItem = useCallback<InquiryBagContextType["updateItem"]>((productId, updates) => {
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, ...updates, quantity: Math.max(1, updates.quantity ?? item.quantity) }
          : item,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: ProductId) => {
    setItems((current) => current.filter((item) => item.productId !== productId));
  }, []);

  const updateLine = useCallback<InquiryBagContextType["updateLine"]>((productId, variantId, updates) => {
    setItems((current) => current.map((item) =>
      item.productId === productId && item.variantId === variantId
        ? { ...item, ...updates, quantity: Math.min(1000, Math.max(1, updates.quantity ?? item.quantity)) }
        : item,
    ));
  }, []);

  const removeLine = useCallback<InquiryBagContextType["removeLine"]>((productId, variantId) => {
    setItems((current) => current.filter((item) => !(item.productId === productId && item.variantId === variantId)));
  }, []);

  const clearBag = useCallback(() => setItems([]), []);

  const addItemValidated = useCallback<InquiryBagContextType["addItemValidated"]>(async (item) => {
    if (pendingAddRef.current) return false;
    pendingAddRef.current = true;
    setPendingAdd(true);
    setAddError("");
    try {
      const product = hasApiBaseUrl()
        ? await fetchProductForSelection(item.productId)
        : canUseDevFixtures() ? fixtureProducts.find((value) => value.slug === item.productId) : undefined;
      const variant = product?.variants.find((value) => value.id === item.variantId);
      const quantity = item.quantity ?? 1;
      const existingQuantity = itemsRef.current.find((value) => value.productId === item.productId && value.variantId === item.variantId)?.quantity ?? 0;
      if (!product || product.status !== "active" ||
        !["PRE_ORDER", "EARLY_ACCESS", "AVAILABLE"].includes(product.commerce?.status ?? "PRE_ORDER") ||
        !variant || variant.available === false ||
        quantity < Math.max(product.commerce?.minimumQuantity ?? 1, variant.minimumQuantity ?? 1) ||
        quantity + existingQuantity > Math.min(product.commerce?.maximumQuantity ?? 1000, variant.maximumQuantity ?? 1000)) {
        throw new Error("Cấu hình này hiện không nhận yêu cầu hoặc số lượng không hợp lệ.");
      }
      addItem({ ...item, quantity });
      setAddedItem({ productName: product.name, variantName: variant.label, quantity });
      setIsCartOpen(true);
      return true;
    } catch (reason) {
      setAddError(reason instanceof Error ? reason.message : "Không thể kiểm tra sản phẩm. Vui lòng thử lại.");
      setIsCartOpen(true);
      return false;
    } finally {
      pendingAddRef.current = false;
      setPendingAdd(false);
    }
  }, [addItem]);

  const dismissAddNotice = useCallback(() => { setAddedItem(null); setAddError(""); }, []);

  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      isCartOpen,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateItem,
      removeItem,
      updateLine,
      removeLine,
      clearBag,
      addItemValidated,
      pendingAdd,
      addedItem,
      addError,
      dismissAddNotice,
    }),
    [
      addError,
      addItem,
      addItemValidated,
      addedItem,
      clearBag,
      closeCart,
      dismissAddNotice,
      isCartOpen,
      items,
      openCart,
      pendingAdd,
      removeItem,
      removeLine,
      toggleCart,
      updateItem,
      updateLine,
    ],
  );

  return <InquiryBagContext.Provider value={value}>{children}</InquiryBagContext.Provider>;
}

export function useInquiryBag() {
  const context = useContext(InquiryBagContext);
  if (!context) {
    throw new Error("useInquiryBag must be used within InquiryBagProvider");
  }

  return context;
}
