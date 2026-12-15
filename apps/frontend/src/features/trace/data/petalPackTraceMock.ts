import type { Language } from "@app/providers/LanguageContext";
import type {
  ActivationResult,
  BatchTrace,
  TraceDocumentItem,
  TraceProof,
  TraceTimelineItem,
  UnitTrace,
  VerificationStatus,
} from "@features/trace/types";
import { TraceApiError } from "@shared/api/trace";
import rawMockdata from "./petalPackTraceMock.json";

export type InternalUnitStatus =
  | "generated"
  | "printed"
  | "packed"
  | "distributed"
  | "activated"
  | "recheck"
  | "suspicious"
  | "compromised"
  | "recalled"
  | "void";

export type MockTraceEventRecord = {
  id: string;
  eventType: string;
  status: string;
  occurredAt: string;
  locationCode: string;
  actorOrg: string;
  payload: Record<string, string>;
  payloadHash: string;
  i18n?: {
    en?: {
      locationLabel?: string;
      actorOrg?: string;
      payload?: Record<string, string>;
    };
  };
};

export type MockTraceDocumentRecord = {
  id: string;
  documentType: string;
  referenceCode: string;
  storageKey: string;
  sha256: string;
  issuedBy: string;
  issuedByEn?: string;
  issuedAt: string;
  visibility: string;
};

export type MockTraceAnchorRecord = {
  id: string;
  revision: number;
  schemaVersion: string;
  rootHash: string;
  previousRootHash: string | null;
  network: string;
  transactionId: string;
  blockNumber: number;
  status: "not-anchored" | "pending" | "confirmed" | "failed";
  confirmedAt: string | null;
};

export type MockTraceBatchRecord = {
  id: string;
  batchCode: string;
  productSlug: "petal-pack";
  sku: string;
  contentVersion: string;
  status: string;
  publicVisibility: boolean;
  productionDate: string;
  packagedAt: string;
  bestBefore: string;
  revision: number;
  version: number;
  recallReason: string | null;
  publicMessage: string | null;
  publicMessageEn: string | null;
  sourceSummary: Record<string, unknown>;
  sourceSummaryEn: Record<string, unknown>;
  events: MockTraceEventRecord[];
  documents: MockTraceDocumentRecord[];
  anchor: MockTraceAnchorRecord;
};

export type MockTraceUnitRecord = {
  id: string;
  publicCode: string;
  demoSecretCode: string;
  batchCode: string;
  status: InternalUnitStatus;
  riskLevel: "normal" | "watch" | "high" | "confirmed";
  riskScore: number;
  scanCount: number;
  uniqueClientCount: number;
  version: number;
  printedAt: string | null;
  packedAt: string | null;
  distributedAt: string | null;
  activatedAt: string | null;
  retailPointHcm: string;
  retailPointHcmEn: string;
  scenarioNote: string;
  anchor: MockTraceAnchorRecord;
};

export type PetalPackTraceMockDataset = {
  $schemaVersion: string;
  datasetId: string;
  updatedAt: string;
  governanceAlignment: {
    ssotDatasetId: string;
    lotusOrigin: string;
    teaOrigin: string;
    craftAndRetailCity: string;
    bundleSchemaVersion: string;
  };
  batches: MockTraceBatchRecord[];
  units: MockTraceUnitRecord[];
};

export const PETAL_PACK_TRACE_MOCKDATA = rawMockdata as unknown as PetalPackTraceMockDataset;

const PUBLIC_STATUS_MAP: Record<InternalUnitStatus, { status: VerificationStatus; messageCode: string }> = {
  generated: { status: "not-distributed", messageCode: "UNIT_NOT_DISTRIBUTED" },
  printed: { status: "not-distributed", messageCode: "UNIT_NOT_DISTRIBUTED" },
  packed: { status: "not-distributed", messageCode: "UNIT_NOT_DISTRIBUTED" },
  distributed: { status: "valid-unactivated", messageCode: "UNIT_VALID_NOT_ACTIVATED" },
  activated: { status: "activated", messageCode: "UNIT_ACTIVATED" },
  recheck: { status: "recheck", messageCode: "UNIT_RECHECK_REQUIRED" },
  suspicious: { status: "suspicious", messageCode: "UNIT_SUSPICIOUS" },
  compromised: { status: "compromised", messageCode: "UNIT_CODE_COMPROMISED" },
  recalled: { status: "recalled", messageCode: "UNIT_RECALLED" },
  void: { status: "invalid", messageCode: "UNIT_VOID" },
};

const ACTIVATION_STORAGE_KEY = "senova_mock_trace_activations_v1";
const memoryActivations = new Map<string, string>();

function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeSecret(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function readPersistedActivation(publicCode: string): string | null {
  const normalized = normalizeCode(publicCode);
  const inMem = memoryActivations.get(normalized);
  if (inMem) return inMem;
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(ACTIVATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed[normalized] ?? null;
  } catch {
    return null;
  }
}

function writePersistedActivation(publicCode: string, activatedAt: string): void {
  const normalized = normalizeCode(publicCode);
  memoryActivations.set(normalized, activatedAt);
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    const raw = window.sessionStorage.getItem(ACTIVATION_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[normalized] = activatedAt;
    window.sessionStorage.setItem(ACTIVATION_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

export function resetMockActivations(): void {
  memoryActivations.clear();
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem(ACTIVATION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage clear errors
  }
}

function mapTimeline(events: MockTraceEventRecord[], language: Language): TraceTimelineItem[] {
  const sorted = [...events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id));
  return sorted.map((ev) => {
    const enOverride = language === "en" ? ev.i18n?.en : undefined;
    const activePayload = enOverride?.payload ?? ev.payload;
    const details: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(activePayload)) {
      if (k !== "title" && !k.startsWith("_") && v !== null && v !== undefined && v !== "") {
        details[k] = v;
      }
    }
    return {
      type: ev.eventType,
      occurredAt: ev.occurredAt,
      title: activePayload.title ?? ev.eventType.replace(/_/g, " "),
      locationLabel: enOverride?.locationLabel ?? ev.locationCode,
      actorOrg: enOverride?.actorOrg ?? ev.actorOrg,
      payloadHash: ev.payloadHash,
      details,
    };
  });
}

function mapDocuments(documents: MockTraceDocumentRecord[], language: Language): TraceDocumentItem[] {
  return [...documents]
    .sort((a, b) => a.sha256.localeCompare(b.sha256))
    .map((doc) => ({
      documentType: doc.documentType,
      sha256: doc.sha256,
      issuedBy: language === "en" ? (doc.issuedByEn ?? doc.issuedBy) : doc.issuedBy,
      issuedAt: doc.issuedAt,
    }));
}

function mapProof(anchor: MockTraceAnchorRecord): TraceProof {
  return {
    status: anchor.status,
    network: anchor.network,
    revision: anchor.revision,
    rootHash: anchor.rootHash,
    localRootHash: anchor.rootHash,
    transactionId: anchor.transactionId,
    match: anchor.status === "confirmed",
  };
}

export function findMockBatchRecord(batchCode: string): MockTraceBatchRecord | undefined {
  const normalized = normalizeCode(batchCode);
  return PETAL_PACK_TRACE_MOCKDATA.batches.find(
    (b) => normalizeCode(b.batchCode) === normalized && b.publicVisibility,
  );
}

export function findMockUnitRecord(publicCode: string): MockTraceUnitRecord | undefined {
  const normalized = normalizeCode(publicCode);
  return PETAL_PACK_TRACE_MOCKDATA.units.find((u) => normalizeCode(u.publicCode) === normalized);
}

export function getMockBatchTrace(batchCode: string, language: Language = "vi"): BatchTrace | undefined {
  const batch = findMockBatchRecord(batchCode);
  if (!batch) return undefined;
  const summary = language === "en" ? batch.sourceSummaryEn : batch.sourceSummary;
  const publicMessage =
    batch.status === "recalled"
      ? language === "en"
        ? (batch.publicMessageEn ?? batch.publicMessage)
        : batch.publicMessage
      : null;

  return {
    batchCode: batch.batchCode,
    productSlug: "petal-pack",
    product: {
      slug: "petal-pack",
      name: "Senova Petal Pack",
      role: language === "en" ? "Open" : "Mở",
    },
    status: batch.status,
    productionDate: batch.productionDate,
    packagedAt: batch.packagedAt,
    bestBefore: batch.bestBefore,
    publicMessage,
    sourceSummary: { ...summary },
    timeline: mapTimeline(batch.events, language),
    documents: mapDocuments(batch.documents, language),
    proof: mapProof(batch.anchor),
    content: {
      experiencePath: "/experience/petal-pack",
      contentVersion: batch.contentVersion,
    },
  };
}

export function getMockUnitTrace(publicCode: string, language: Language = "vi"): UnitTrace | undefined {
  const unit = findMockUnitRecord(publicCode);
  if (!unit) return undefined;
  const batch = PETAL_PACK_TRACE_MOCKDATA.batches.find((b) => b.batchCode === unit.batchCode);
  if (!batch) return undefined;

  const sessionActivatedAt = readPersistedActivation(unit.publicCode);
  const effectiveInternalStatus: InternalUnitStatus =
    batch.status === "recalled"
      ? "recalled"
      : sessionActivatedAt && unit.status === "distributed"
        ? "activated"
        : unit.status;
  const effectiveActivatedAt = sessionActivatedAt ?? unit.activatedAt;
  const mappedStatus = PUBLIC_STATUS_MAP[effectiveInternalStatus];
  const baseSummary = language === "en" ? batch.sourceSummaryEn : batch.sourceSummary;
  const retailPoint = language === "en" ? unit.retailPointHcmEn : unit.retailPointHcm;
  const publicMessage =
    mappedStatus.status === "recalled"
      ? language === "en"
        ? (batch.publicMessageEn ?? batch.publicMessage)
        : batch.publicMessage
      : null;

  return {
    publicCode: unit.publicCode,
    product: {
      slug: "petal-pack",
      name: "Senova Petal Pack",
      role: language === "en" ? "Open" : "Mở",
    },
    batch: {
      batchCode: batch.batchCode,
      productionDate: batch.productionDate,
      packagedAt: batch.packagedAt,
      bestBefore: batch.bestBefore,
    },
    verification: {
      status: mappedStatus.status,
      activatedAt: effectiveActivatedAt,
      messageCode: mappedStatus.messageCode,
      publicMessage,
    },
    trace: {
      sourceSummary: {
        ...baseSummary,
        retailPointHcm: retailPoint,
      },
      timeline: mapTimeline(batch.events, language),
      documents: mapDocuments(batch.documents, language),
    },
    proof: mapProof(unit.anchor),
    content: {
      experiencePath: "/experience/petal-pack",
      contentVersion: batch.contentVersion,
    },
  };
}

export function activateMockUnit(publicCode: string, secretCode: string): ActivationResult {
  const unit = findMockUnitRecord(publicCode);
  if (!unit) {
    throw new TraceApiError("TRACE_UNIT_NOT_FOUND", "Trace unit was not found.", 404);
  }
  const batch = PETAL_PACK_TRACE_MOCKDATA.batches.find((b) => b.batchCode === unit.batchCode);
  if (unit.status === "void" || unit.status === "recalled" || batch?.status === "recalled") {
    throw new TraceApiError("TRACE_UNIT_RECALLED", "Trace unit cannot be activated.", 409);
  }
  if (unit.status === "generated" || unit.status === "printed" || unit.status === "packed") {
    throw new TraceApiError("TRACE_UNIT_NOT_DISTRIBUTED", "Trace unit has not been distributed.", 409);
  }
  if (normalizeSecret(secretCode) !== normalizeSecret(unit.demoSecretCode)) {
    throw new TraceApiError("SECRET_CODE_INVALID", "The verification code is invalid.", 400);
  }

  const existingActivatedAt = readPersistedActivation(unit.publicCode) ?? unit.activatedAt;
  if (
    existingActivatedAt ||
    ["activated", "recheck", "suspicious", "compromised"].includes(unit.status)
  ) {
    const activatedAt = existingActivatedAt ?? new Date().toISOString();
    const mapped = PUBLIC_STATUS_MAP[unit.status === "distributed" ? "activated" : unit.status];
    return {
      result: "already-activated",
      verificationStatus: mapped.status,
      activatedAt,
      messageCode: "UNIT_ALREADY_ACTIVATED",
    };
  }

  const nowIso = new Date().toISOString();
  writePersistedActivation(unit.publicCode, nowIso);
  return {
    result: "activated",
    verificationStatus: "activated",
    activatedAt: nowIso,
    messageCode: "ACTIVATION_SUCCESS",
  };
}

export function listMockPetalPackDirectory() {
  return {
    batches: PETAL_PACK_TRACE_MOCKDATA.batches.map((b) => ({
      batchCode: b.batchCode,
      sku: b.sku,
      status: b.status,
      productionDate: b.productionDate,
      packagedAt: b.packagedAt,
      bestBefore: b.bestBefore,
      lotusRegion: String(b.sourceSummary.lotusRegion ?? ""),
      teaRegion: String(b.sourceSummary.teaRegion ?? ""),
      distributionRegion: String(b.sourceSummary.distributionRegion ?? ""),
      rootHash: b.anchor.rootHash,
    })),
    units: PETAL_PACK_TRACE_MOCKDATA.units.map((u) => ({
      publicCode: u.publicCode,
      demoSecretCode: u.demoSecretCode,
      batchCode: u.batchCode,
      internalStatus: u.status,
      publicVerificationStatus: PUBLIC_STATUS_MAP[u.status].status,
      retailPointHcm: u.retailPointHcm,
      scenarioNote: u.scenarioNote,
    })),
  };
}
