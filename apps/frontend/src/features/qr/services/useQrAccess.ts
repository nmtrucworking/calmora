import { useMemo } from "react";
import { useRouter } from "@app/router/RouterState";
import {
  hasValidQrAccess,
  type QrAccessGrant,
} from "./qrAccessSession";

export function useQrAccess(productSlug: string | undefined): {
  hasAccess: boolean;
  grant: QrAccessGrant | null;
} {
  const { search } = useRouter();
  return useMemo(() => hasValidQrAccess(productSlug, search), [productSlug, search]);
}
