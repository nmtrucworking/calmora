export type ProductStatus = "draft" | "active" | "archived";
export type QrStatus = "active" | "paused" | "expired" | "revoked";
export type SubmissionStatus = "new" | "contacted" | "qualified" | "closed";
export type SubmissionKind = "feedback" | "pre-order" | "sample-interest" | "contact" | "partners";

export type ProductVariant = {
  id: string;
  label: string;
  note: string;
};

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  line: string;
  role: string;
  tagline: string;
  shortDescription: string;
  image: string;
  priceLabel: string;
  availability: string;
  status: ProductStatus;
  variants: ProductVariant[];
  updatedAt: string;
  version?: number;
};

export type QrRecord = {
  id: string;
  code: string;
  productSlug: string;
  batchCode: string;
  contentVersion: string;
  destination: string;
  campaign: string;
  locale: "vi" | "en";
  status: QrStatus;
  expiresAt?: string;
  scans: number;
  createdAt: string;
  updatedAt?: string;
  version?: number;
};

export type SubmissionActivity = {
  id: string;
  author: string;
  content: string;
  createdAt: string;
};

export type Submission = {
  id: string;
  reference: string;
  kind: SubmissionKind;
  status: SubmissionStatus;
  assignee: string;
  assignedTo?: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  productSlug?: string;
  items?: { productId: string; productName: string; variantId: string; variantName: string; quantity: number }[];
  paymentPreference?: string;
  deliveryPreference?: string;
  shippingAddress?: { recipientName: string; recipientPhone: string; province: string; district: string; ward: string; street: string };
  giftMessage?: string;
  message: string;
  source: string;
  createdAt: string;
  activities: SubmissionActivity[];
};

export type AnalyticsPoint = {
  label: string;
  scans: number;
  submissions: number;
};

export type AdminSession = {
  id?: string;
  name: string;
  email: string;
  role: string;
  permissions?: string[];
};

export type AdminState = {
  products: AdminProduct[];
  qrRecords: QrRecord[];
  submissions: Submission[];
  analytics: AnalyticsPoint[];
  dashboard?: AdminDashboard;
};

export type AdminDashboard = {
  activeProducts: number;
  activeQrRecords: number;
  openLeads: number;
  totalScans: number;
  totalSubmissions: number;
  conversionRate: number;
  submissionsByStatus: Record<string, number>;
  series: AnalyticsPoint[];
  scansByProduct: { productSlug: string; scans: number }[];
  range: { fromDate?: string; toDate?: string; timezone: string };
};

export type AdminUser = { id: string; name: string; email: string; status: "active" | "disabled" };

export type QrExperienceStep = { label: string; title: string; text: string };
export type AdminQrContent = {
  productSlug: string;
  version: string;
  locale: "vi" | "en";
  status: "draft" | "published";
  contentViewed: string;
  eyebrow: string;
  title: string;
  lede: string;
  story: { title: string; paragraphs: string[] };
  culture: { title: string; paragraphs: string[]; sourceNotes: string[] };
  guidance: { title: string; intro: string; steps: QrExperienceStep[]; safetyNote?: string | null };
  reflectionPrompt: string;
  cta: { primary: { label: string; href: string }; secondary?: { label: string; href: string } };
  updatedAt?: string;
};

export type AdminQrOverride = {
  batchCode: string;
  productSlug: string;
  contentVersion: string;
  status: "active" | "disabled";
  guidanceOverride?: AdminQrContent["guidance"];
  notice?: string;
  updatedAt?: string;
};

export type ToastMessage = {
  id: string;
  tone: "success" | "error" | "info";
  message: string;
};

export type TraceBatchStatus =
  | "draft"
  | "processing"
  | "qa_pending"
  | "approved"
  | "distributed"
  | "recalled"
  | "closed"
  | "void";

export type TraceUnitInternalStatus =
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

export type TraceRiskLevel = "normal" | "watch" | "high" | "confirmed";
export type TraceTransitionAction = "mark-printed" | "mark-packed" | "mark-distributed";
export type TraceRiskDecision = "clear-false-positive" | "confirm-misuse" | "mark-recheck";

export type AdminTraceUnitCounts = {
  total: number;
  generated: number;
  printed: number;
  packed: number;
  distributed: number;
  activated: number;
  risk: number;
  recalled: number;
  void: number;
};

export type AdminTraceBatchSummary = {
  id: string;
  batchCode: string;
  productSlug: string;
  contentVersion?: string | null;
  status: TraceBatchStatus;
  productionDate?: string | null;
  packagedAt?: string | null;
  bestBefore?: string | null;
  sourceSummary: Record<string, unknown>;
  publicVisibility: boolean;
  revision: number;
  version: number;
  recallReason?: string | null;
  publicMessage?: string | null;
  eventCount: number;
  unitCounts: AdminTraceUnitCounts;
  anchorStatus: string;
  anchoredRootHash?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AdminTraceEvent = {
  id: string;
  eventType: string;
  title: string;
  status: string;
  occurredAt: string;
  locationCode?: string | null;
  actorOrg?: string | null;
  payload: Record<string, unknown>;
  payloadHash: string;
};

export type AdminTraceDocument = {
  id: string;
  documentType: string;
  sha256: string;
  visibility: string;
  issuedBy?: string | null;
  issuedAt?: string | null;
};

export type AdminTraceAnchor = {
  id: string;
  entityType?: string;
  entityId?: string;
  revision: number;
  rootHash: string;
  network: string;
  transactionId?: string | null;
  blockNumber?: number | null;
  status: string;
  confirmedAt?: string | null;
};

export type AdminTraceBatchDetail = AdminTraceBatchSummary & {
  events: AdminTraceEvent[];
  documents: AdminTraceDocument[];
  anchors: AdminTraceAnchor[];
};

export type AdminTraceUnit = {
  id: string;
  batchId: string;
  batchCode: string;
  productSlug: string;
  publicCode: string;
  status: TraceUnitInternalStatus;
  riskLevel: TraceRiskLevel;
  riskScore: number;
  scanCount: number;
  uniqueClientCount: number;
  version: number;
  printedAt?: string | null;
  packedAt?: string | null;
  distributedAt?: string | null;
  activatedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AdminTraceIssueResult = {
  quantity: number;
  units: { unitId: string; publicCode: string; secretCode: string }[];
  csv: string;
  warning: string;
};

export type AdminTraceBulkTransitionResult = {
  action: TraceTransitionAction;
  dryRun: boolean;
  totalRequested: number;
  validCount: number;
  invalidCount: number;
  updatedCount: number;
  validCodes: string[];
  invalid: { publicCode: string; reason: string }[];
};

export type AdminTraceOutboxJob = {
  id: string;
  aggregateType: string;
  aggregateId: string;
  revision: number;
  status: string;
  attempts: number;
  lastError?: string | null;
  availableAt?: string | null;
  updatedAt?: string | null;
};
