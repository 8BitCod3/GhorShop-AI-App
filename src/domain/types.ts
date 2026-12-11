export type Language = 'en' | 'bn';

export type UserRole = 'seller' | 'helper' | 'reseller' | 'admin' | 'auditor';

export type OrderStatus =
  | 'Draft'
  | 'Awaiting info'
  | 'Reserved'
  | 'Payment review'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Returned'
  | 'Cancelled';

export type ChannelType = 'Messenger' | 'WhatsApp' | 'Facebook Live';

export type PaymentProvider = 'bKash' | 'Nagad' | 'Rocket' | 'COD';

export type ReconciliationStatus =
  | 'Matched'
  | 'Partial'
  | 'Duplicate'
  | 'Not found'
  | 'Needs review';

export type AutonomyLevel = 'suggest' | 'draft_approve' | 'auto_low_risk';

export type DeliveryRiskLevel = 'Low' | 'Medium' | 'High';

export type ExecutionMode = 'AI' | 'Rules fallback';

export interface Shop {
  id: string;
  name: string;
  nameBn: string;
  ownerName: string;
  location: string;
  timezone: 'Asia/Dhaka';
  currency: 'BDT';
  aiEnabled: boolean;
  defaultLanguage: Language;
  dhakaDeliveryMinor: number;
  outsideDhakaDeliveryMinor: number;
  reservationMinutes: number;
  toneInstruction: string;
  autonomy: {
    extraction: AutonomyLevel;
    reservation: AutonomyLevel;
    reply: AutonomyLevel;
    paymentConfirm: AutonomyLevel;
    releaseExpiredHold: AutonomyLevel;
  };
}

export interface Membership {
  id: string;
  shopId: string;
  userName: string;
  role: UserRole;
  phoneMasked: string;
  active: boolean;
}

export interface Customer {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  phoneMasked: string;
  address: string;
  district: string;
  area: string;
  preferredLanguage: Language;
  failedDeliveriesCount: number;
  totalOrders: number;
  consentMarketing: boolean;
  consentDataStorage: boolean;
  notes: string;
  createdAt: string;
}

export interface ConsentRecord {
  id: string;
  shopId: string;
  customerId: string;
  purpose: string;
  granted: boolean;
  updatedAt: string;
}

export interface Product {
  id: string;
  shopId: string;
  code: string;
  name: string;
  nameBn: string;
  category: 'Clothing' | 'Homemade Food';
  description: string;
  imageUrl?: string;
  activeForLive: boolean;
  createdAt: string;
}

export interface Variant {
  id: string;
  shopId: string;
  productId: string;
  sku: string;
  label: string;
  priceMinor: number;
  onHand: number;
  reserved: number;
  lowStockThreshold: number;
}

export interface StockMovement {
  id: string;
  shopId: string;
  variantId: string;
  delta: number;
  reason: 'seed' | 'reserve' | 'release' | 'ship' | 'return' | 'manual_adjust';
  referenceId: string;
  actor: string;
  createdAt: string;
}

export interface Reservation {
  id: string;
  shopId: string;
  orderId: string;
  variantId: string;
  quantity: number;
  status: 'Active' | 'Released' | 'Consumed' | 'Expired';
  expiresAt: string;
  createdAt: string;
}

export interface ExtractedField<T> {
  value: T | null;
  confidence: number;
  evidence: string;
}

export interface ExtractionResult {
  customerName: ExtractedField<string>;
  phone: ExtractedField<string>;
  address: ExtractedField<string>;
  district: ExtractedField<string>;
  area: ExtractedField<string>;
  productCode: ExtractedField<string>;
  variantLabel: ExtractedField<string>;
  quantity: ExtractedField<number>;
  deliveryPreference: ExtractedField<'Dhaka' | 'Outside Dhaka' | 'Pickup'>;
  paymentClaimTxId: ExtractedField<string>;
  paymentClaimProvider: ExtractedField<PaymentProvider>;
  paymentClaimAmountMinor: ExtractedField<number>;
  missingFields: string[];
  detectedLanguage: 'Bangla' | 'English' | 'Banglish';
  draftReplyEn: string;
  draftReplyBn: string;
  injectionDetected: boolean;
  injectionReason?: string;
  mode: ExecutionMode;
  sourcesUsed: string[];
}

export interface InboxMessage {
  id: string;
  shopId: string;
  eventId: string;
  channel: ChannelType;
  senderHandle: string;
  customerId?: string;
  rawText: string;
  receivedAt: string;
  status: 'Unread' | 'Extracted' | 'Converted' | 'Replied' | 'Flagged';
  extraction?: ExtractionResult;
  linkedOrderId?: string;
  replySentText?: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actor: string;
  reason: string;
  createdAt: string;
}

export interface DeliveryRiskAssessment {
  level: DeliveryRiskLevel;
  score: number;
  factors: string[];
  suggestedActionEn: string;
  suggestedActionBn: string;
}

export interface Order {
  id: string;
  shopId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhoneMasked: string;
  deliveryAddress: string;
  district: string;
  area: string;
  channel: ChannelType;
  sourceMessageId?: string;
  resellerId?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotalMinor: number;
  deliveryChargeMinor: number;
  totalMinor: number;
  paidMinor: number;
  paymentMethod: PaymentProvider;
  claimedTxId?: string;
  reconciliationStatus?: ReconciliationStatus;
  riskAssessment: DeliveryRiskAssessment;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLedgerEntry {
  id: string;
  shopId: string;
  provider: 'bKash' | 'Nagad' | 'Rocket';
  txId: string;
  amountMinor: number;
  senderMasked: string;
  receivedAt: string;
  claimedByOrderId?: string;
  verifiedBy?: string;
  status: 'Unclaimed' | 'Matched' | 'Disputed';
}

export interface Reconciliation {
  id: string;
  shopId: string;
  orderId: string;
  ledgerEntryId?: string;
  claimedTxId?: string;
  claimedAmountMinor: number;
  matchedAmountMinor: number;
  result: ReconciliationStatus;
  explanation: string;
  mode: ExecutionMode;
  approvedBy?: string;
  createdAt: string;
}

export interface Shipment {
  id: string;
  shopId: string;
  orderId: string;
  orderNumber: string;
  courier: 'Steadfast' | 'Pathao' | 'RedX';
  trackingCode: string;
  zone: 'Dhaka Metro' | 'Dhaka Suburb' | 'Outside Dhaka';
  chargeMinor: number;
  codAmountMinor: number;
  status: 'Booked' | 'In Transit' | 'Delayed' | 'Delivered' | 'Returned';
  lastUpdate: string;
  delayAlerted: boolean;
  createdAt: string;
}

export interface Reseller {
  id: string;
  shopId: string;
  name: string;
  phoneMasked: string;
  commissionRateBps: number;
  totalOrders: number;
  active: boolean;
}

export interface Commission {
  id: string;
  shopId: string;
  resellerId: string;
  resellerName: string;
  orderId: string;
  orderNumber: string;
  orderTotalMinor: number;
  amountMinor: number;
  status: 'Pending' | 'Payable' | 'Paid';
  createdAt: string;
}

export interface SocialPost {
  id: string;
  shopId: string;
  productId: string;
  captionEn: string;
  captionBn: string;
  captionBilingual: string;
  priceVerifiedMinor: number;
  stockSnapshot: number;
  status: 'Draft' | 'Approved' | 'Published';
  mode: ExecutionMode;
  createdAt: string;
}

export interface KnowledgeEntry {
  id: string;
  shopId: string;
  category:
    | 'Catalogue'
    | 'Delivery Zones'
    | 'Return Policy'
    | 'Payment Instructions'
    | 'Message Templates'
    | 'FAQ'
    | 'Prohibited Claims';
  title: string;
  contentEn: string;
  contentBn: string;
  owner: string;
  language: 'en' | 'bn' | 'bilingual';
  version: number;
  effectiveDate: string;
  status: 'Approved' | 'Draft' | 'Archived';
}

export interface MemoryItem {
  id: string;
  shopId: string;
  layer: 'customer' | 'shop' | 'learning';
  customerId?: string;
  key: string;
  value: string;
  source: string;
  createdAt: string;
}

export interface AutomationRule {
  id: string;
  shopId: string;
  name: string;
  nameBn: string;
  trigger: string;
  condition: string;
  action: string;
  approvalRule: 'Automatic' | 'Human Approval Required';
  enabled: boolean;
  runsCount: number;
  lastRunAt?: string;
}

export interface AutomationRun {
  id: string;
  shopId: string;
  ruleId: string;
  ruleName: string;
  idempotencyKey: string;
  status: 'Succeeded' | 'Awaiting Approval' | 'Failed' | 'Deduplicated';
  summary: string;
  createdAt: string;
}

export interface AgentRun {
  id: string;
  shopId: string;
  agentName: string;
  inputSummary: string;
  outputSummary: string;
  confidence: number;
  mode: ExecutionMode;
  sourcesUsed: string[];
  approvalRequired: boolean;
  status: 'Completed' | 'Blocked' | 'Fallback';
  durationMs: number;
  createdAt: string;
}

export interface ApprovalItem {
  id: string;
  shopId: string;
  type: 'Order Creation' | 'Payment Confirmation' | 'Outbound Reply' | 'Courier Booking' | 'Payout';
  targetId: string;
  summary: string;
  agentName: string;
  confidence: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  decidedBy?: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  shopId: string;
  actor: string;
  agent: string;
  action: string;
  recordType: string;
  recordId: string;
  beforeSummary: string;
  afterSummary: string;
  engineVersion: string;
  approvalId?: string;
  result: 'Success' | 'Blocked' | 'Flagged';
  createdAt: string;
}

export interface Incident {
  id: string;
  shopId: string;
  severity: 'Low' | 'Medium' | 'High';
  title: string;
  details: string;
  status: 'Open' | 'Mitigated' | 'Resolved';
  reportedBy: string;
  createdAt: string;
}

export interface LiveClaim {
  id: string;
  shopId: string;
  buyerHandle: string;
  rawComment: string;
  productCode: string;
  variantLabel: string;
  quantity: number;
  queuePosition: number;
  status: 'Queued' | 'Converted' | 'Waitlisted (Out of Stock)';
  orderId?: string;
  createdAt: string;
}

export interface ShopSandboxState {
  shop: Shop;
  memberships: Membership[];
  customers: Customer[];
  consents: ConsentRecord[];
  products: Product[];
  variants: Variant[];
  stockMovements: StockMovement[];
  reservations: Reservation[];
  messages: InboxMessage[];
  orders: Order[];
  orderEvents: OrderEvent[];
  payments: PaymentLedgerEntry[];
  reconciliations: Reconciliation[];
  shipments: Shipment[];
  resellers: Reseller[];
  commissions: Commission[];
  posts: SocialPost[];
  knowledgeEntries: KnowledgeEntry[];
  memoryItems: MemoryItem[];
  automations: AutomationRule[];
  automationRuns: AutomationRun[];
  agentRuns: AgentRun[];
  approvals: ApprovalItem[];
  auditEvents: AuditEvent[];
  incidents: Incident[];
  liveClaims: LiveClaim[];
  processedEventIds: string[];
  currentRole: UserRole;
  language: Language;
}
