export type VerificationStatus =
  | "not-distributed"
  | "valid-unactivated"
  | "activated"
  | "recheck"
  | "suspicious"
  | "compromised"
  | "recalled"
  | "invalid";

export type TraceTimelineItem = {
  type: string;
  occurredAt: string;
  title?: string;
  locationLabel?: string | null;
  actorOrg?: string | null;
  payloadHash?: string | null;
  details?: Record<string, unknown>;
};

export type TraceDocumentItem = {
  documentType: string;
  sha256: string;
  issuedBy?: string | null;
  issuedAt?: string | null;
};

export type TraceProof = {
  status: "not-anchored" | "pending" | "confirmed" | "failed";
  network: string;
  revision?: number;
  rootHash?: string | null;
  localRootHash?: string | null;
  transactionId?: string | null;
  match: boolean;
};

export type UnitTrace = {
  publicCode: string;
  product: { slug: string; name: string; role: string };
  batch: {
    batchCode: string;
    productionDate?: string | null;
    packagedAt?: string | null;
    bestBefore?: string | null;
  };
  verification: {
    status: VerificationStatus;
    activatedAt?: string | null;
    messageCode: string;
    publicMessage?: string | null;
  };
  trace: {
    sourceSummary: Record<string, unknown>;
    timeline: TraceTimelineItem[];
    documents?: TraceDocumentItem[];
  };
  proof: TraceProof;
  content: { experiencePath: string; contentVersion: string };
};

export type BatchTrace = {
  batchCode: string;
  productSlug: string;
  product?: { slug: string; name: string; role: string };
  status: string;
  productionDate?: string | null;
  packagedAt?: string | null;
  bestBefore?: string | null;
  publicMessage?: string | null;
  sourceSummary: Record<string, unknown>;
  timeline: TraceTimelineItem[];
  documents?: TraceDocumentItem[];
  proof?: TraceProof;
  content?: { experiencePath: string; contentVersion: string };
};

export type ActivationResult = {
  result: "activated" | "already-activated";
  verificationStatus: VerificationStatus;
  activatedAt: string;
  messageCode: string;
};
