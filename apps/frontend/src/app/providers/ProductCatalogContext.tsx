/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { products as localProducts, type SenovaProduct } from "@features/products/data/products";
import type { CatalogDataSource } from "@features/products/utils/resolvePublicProduct";
import { canUseDevFixtures, hasApiBaseUrl } from "@shared/api/config";
import { CatalogApiError, fetchProducts, subscribeCatalogUpdates } from "@shared/api/products";
import { trackEvent } from "@shared/analytics/analytics";

type ProductCatalogContextValue = {
  products: SenovaProduct[];
  catalogSource: CatalogDataSource;
  isLoading: boolean;
  error?: CatalogApiError;
  refreshCatalog: () => Promise<void>;
  getProductBySlug: (slug: string) => SenovaProduct | undefined;
};

const activeLocalProducts = localProducts.filter((item) => item.status === "active");

const fallbackContextValue: ProductCatalogContextValue = {
  products: activeLocalProducts,
  catalogSource: "mock-fallback",
  isLoading: false,
  refreshCatalog: async () => undefined,
  getProductBySlug: (slug: string) =>
    activeLocalProducts.find((product) => product.slug === slug),
};

const ProductCatalogContext = createContext<ProductCatalogContextValue>(fallbackContextValue);

export function ProductCatalogProvider({ children }: { children: ReactNode }) {
  const usesRemoteApi = hasApiBaseUrl();
  const usesFixtures = canUseDevFixtures();
  const [products, setProducts] = useState<SenovaProduct[]>(
    usesRemoteApi ? [] : activeLocalProducts,
  );
  const [catalogSource, setCatalogSource] = useState<CatalogDataSource>(
    usesRemoteApi ? "api" : "mock-fallback",
  );
  const [hasLoadedRemote, setHasLoadedRemote] = useState(false);
  const [isLoading, setIsLoading] = useState(usesRemoteApi && !usesFixtures);
  const [error, setError] = useState<CatalogApiError | undefined>(
    !usesRemoteApi && !usesFixtures
      ? new CatalogApiError("API_NOT_CONFIGURED", "Product catalog API is not configured.")
      : undefined,
  );

  const loadCatalog = useCallback(
    (signal?: AbortSignal): Promise<void> => {
      if (usesFixtures) {
        trackEvent({ eventName: "catalog_local_fallback", source: "api_not_configured" });
        return Promise.resolve();
      }
      if (!usesRemoteApi) {
        return Promise.resolve();
      }
      return fetchProducts(signal)
        .then((catalog) => {
          setProducts(catalog);
          setCatalogSource("api");
          setHasLoadedRemote(true);
          setError(undefined);
        })
        .catch((reason: unknown) => {
          if (reason instanceof DOMException && reason.name === "AbortError") return;
          const catalogError =
            reason instanceof CatalogApiError
              ? reason
              : new CatalogApiError("NETWORK_ERROR", "Product catalog is unavailable.");
          setProducts((current) => (hasLoadedRemote ? current : activeLocalProducts));
          setCatalogSource((current) => (hasLoadedRemote ? current : "mock-fallback"));
          setError(catalogError);
          trackEvent({
            eventName: "catalog_local_fallback",
            source: catalogError.code,
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
    },
    [hasLoadedRemote, usesFixtures, usesRemoteApi],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  useEffect(() => {
    if (!usesRemoteApi || usesFixtures) return;
    const unsubscribe = subscribeCatalogUpdates(() => {
      void loadCatalog();
    });
    const handleFocus = () => {
      void loadCatalog();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadCatalog, usesFixtures, usesRemoteApi]);

  const refreshCatalog = useCallback(async () => {
    await loadCatalog();
  }, [loadCatalog]);

  const value = useMemo<ProductCatalogContextValue>(
    () => ({
      products,
      catalogSource,
      isLoading,
      error,
      refreshCatalog,
      getProductBySlug: (slug) => {
        if (!slug) return undefined;
        const found = products.find(
          (product) =>
            product.slug === slug &&
            product.status !== "draft" &&
            product.status !== "archived",
        );
        if (found) return found;
        if (hasLoadedRemote || (usesRemoteApi && isLoading)) {
          return undefined;
        }
        return activeLocalProducts.find((product) => product.slug === slug);
      },
    }),
    [catalogSource, error, hasLoadedRemote, isLoading, products, refreshCatalog, usesRemoteApi],
  );
  return <ProductCatalogContext.Provider value={value}>{children}</ProductCatalogContext.Provider>;
}

export function useProductCatalog() {
  return useContext(ProductCatalogContext);
}
