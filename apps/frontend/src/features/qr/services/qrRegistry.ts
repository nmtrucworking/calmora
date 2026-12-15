import { qrRecords } from "@features/qr/data/qrRecords";
import type { QrRecord, QrResolveResult, QrStatus } from "@features/qr/types/qr";
import { findMockBatchRecord, findMockUnitRecord } from "@features/trace/data/petalPackTraceMock";
import { createQrAccessTicket } from "./qrAccessSession";

export function normalizeQrCode(code: string) {
  return code.trim().toUpperCase();
}

export function getQrRecord(code: string) {
  const normalizedCode = normalizeQrCode(code);
  return qrRecords.find((record) => record.code === normalizedCode);
}

export function resolveQrStatus(record: QrRecord, now = new Date()): QrStatus {
  if (record.status === "paused" || record.status === "revoked") {
    return record.status;
  }

  if (record.expiresAt && new Date(record.expiresAt).getTime() < now.getTime()) {
    return "expired";
  }

  if (record.activeFrom && new Date(record.activeFrom).getTime() > now.getTime()) {
    return "paused";
  }

  return "active";
}

export function buildQrContentViewed(record: Pick<QrRecord, "productSlug">) {
  return `${record.productSlug}-scan`;
}

export function buildExperienceUrl(
  record: Pick<QrRecord, "destination" | "batchCode" | "code" | "productSlug" | "contentVersion">,
  existingTicket?: string,
) {
  if (!record.destination.startsWith("/experience/")) {
    return "/products";
  }

  const batch = record.batchCode ?? record.code;
  const ticket = existingTicket ?? createQrAccessTicket(record.code, record.productSlug, batch);
  const searchParams = new URLSearchParams({
    batch,
    code: record.code,
    source: "qr",
    content: buildQrContentViewed(record),
    version: record.contentVersion,
    ticket,
  });

  return `${record.destination}?${searchParams.toString()}`;
}

export function resolveQrCode(code: string, now = new Date()): QrResolveResult {
  const normalizedCode = normalizeQrCode(code);
  const record = getQrRecord(normalizedCode);

  if (!record) {
    const mockUnit = findMockUnitRecord(normalizedCode);
    if (mockUnit) {
      const unitQrStatus: QrStatus = mockUnit.status === "void" ? "revoked" : "active";
      const ticket =
        unitQrStatus === "active"
          ? createQrAccessTicket(mockUnit.publicCode, "petal-pack", mockUnit.batchCode, now.getTime())
          : undefined;
      return {
        code: mockUnit.publicCode,
        productSlug: "petal-pack",
        batchCode: mockUnit.batchCode,
        contentVersion: "v1",
        contentViewed: "petal-pack-scan",
        destination: "/experience/petal-pack",
        redirectUrl:
          unitQrStatus === "active"
            ? buildExperienceUrl(
                {
                  code: mockUnit.publicCode,
                  productSlug: "petal-pack",
                  batchCode: mockUnit.batchCode,
                  contentVersion: "v1",
                  destination: "/experience/petal-pack",
                },
                ticket,
              )
            : undefined,
        traceUrl: unitQrStatus === "active" ? `/trace/${mockUnit.publicCode}` : undefined,
        flowType: "unit-trace",
        ticket,
        status: unitQrStatus,
      };
    }

    const mockBatch = findMockBatchRecord(normalizedCode);
    if (mockBatch) {
      const ticket = createQrAccessTicket(mockBatch.batchCode, "petal-pack", mockBatch.batchCode, now.getTime());
      return {
        code: mockBatch.batchCode,
        productSlug: "petal-pack",
        batchCode: mockBatch.batchCode,
        contentVersion: mockBatch.contentVersion,
        contentViewed: "petal-pack-scan",
        destination: "/experience/petal-pack",
        redirectUrl: buildExperienceUrl(
          {
            code: mockBatch.batchCode,
            productSlug: "petal-pack",
            batchCode: mockBatch.batchCode,
            contentVersion: mockBatch.contentVersion,
            destination: "/experience/petal-pack",
          },
          ticket,
        ),
        traceUrl: `/trace/${mockBatch.batchCode}`,
        flowType: "batch-trace",
        ticket,
        status: "active",
      };
    }

    return {
      code: normalizedCode,
      status: "unknown",
      message: "QR code is not recognized.",
    };
  }

  const status = resolveQrStatus(record, now);
  const contentViewed = buildQrContentViewed(record);
  const ticket = status === "active" ? createQrAccessTicket(record.code, record.productSlug, record.batchCode ?? record.code, now.getTime()) : undefined;

  return {
    code: record.code,
    productSlug: record.productSlug,
    batchCode: record.batchCode,
    contentVersion: record.contentVersion,
    contentViewed,
    destination: record.destination,
    redirectUrl: status === "active" ? buildExperienceUrl(record, ticket) : undefined,
    traceUrl: status === "active" ? `/trace/${record.batchCode ?? record.code}` : undefined,
    ticket,
    status,
  };
}
