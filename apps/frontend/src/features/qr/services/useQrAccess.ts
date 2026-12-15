import { useMemo } from "react";
import { useRouter } from "@app/router/RouterState";
import {
  hasValidQrAccess,
  type QrAccessGrant,
} from "./qrAccessSession";

export function useQrAccess(
  productSlug: string | undefined,
  options?: { requireUrlTicket?: boolean },
): {
  hasAccess: boolean;
  grant: QrAccessGrant | null;
} {
  const { search } = useRouter();
  const requireUrlTicket = options?.requireUrlTicket ?? false;
  return useMemo(
    () => hasValidQrAccess(productSlug, search, undefined, { requireUrlTicket }),
    [productSlug, requireUrlTicket, search],
  );
}
