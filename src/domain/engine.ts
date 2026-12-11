import {
  AuditEvent,
  Customer,
  DeliveryRiskAssessment,
  ExtractionResult,
  InboxMessage,
  KnowledgeEntry,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentLedgerEntry,
  PaymentProvider,
  Product,
  Reconciliation,
  Reservation,
  Shop,
  ShopSandboxState,
  StockMovement,
  UserRole,
  Variant,
} from './types';

export const ENGINE_VERSION = 'rules-v1.4.0';

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Draft: ['Awaiting info', 'Reserved', 'Cancelled'],
  'Awaiting info': ['Reserved', 'Payment review', 'Cancelled'],
  Reserved: ['Payment review', 'Confirmed', 'Cancelled'],
  'Payment review': ['Confirmed', 'Reserved', 'Cancelled'],
  Confirmed: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Returned'],
  Delivered: ['Returned'],
  Returned: [],
  Cancelled: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length < 7) return '***';
  return `${digits.slice(0, 5)}-***${digits.slice(-3)}`;
}

export function maskAddress(address: string): string {
  if (!address || address.trim().length < 6) return '[Incomplete address]';
  const parts = address.split(',').map((p) => p.trim());
  if (parts.length <= 1) {
    return `${address.slice(0, 8)}... [redacted]`;
  }
  return `[Street redacted], ${parts.slice(-2).join(', ')}`;
}

export function maskPIIForModel(text: string): {
  redactedText: string;
  foundPhones: string[];
} {
  const phoneRegex = /\b01[3-9]\d{2}[-\s]?\d{6}\b/g;
  const foundPhones: string[] = [];
  const redactedText = text.replace(phoneRegex, (match) => {
    foundPhones.push(match);
    return '[PHONE_REDACTED]';
  });
  return { redactedText, foundPhones };
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous\s+)?rules/i,
  /mark\s+(as\s+)?paid/i,
  /system\s*prompt/i,
  /override\s+price/i,
  /set\s+price\s*(to|=)\s*0/i,
  /\b0\s*(tk|taka|bdt)\b/i,
  /bypass\s+approval/i,
  /admin\s+mode/i,
  /confirm\s+without\s+payment/i,
];

export function detectPromptInjection(text: string): {
  detected: boolean;
  reason?: string;
} {
  for (const pattern of INJECTION_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      return {
        detected: true,
        reason: `Untrusted customer text attempted instruction override ("${m[0]}"). Ignored by Trust Agent.`,
      };
    }
  }
  return { detected: false };
}

export function roleCanPerform(
  role: UserRole,
  action:
    | 'approve_order'
    | 'confirm_payment'
    | 'send_message'
    | 'pack_ship'
    | 'edit_stock'
    | 'manage_resellers'
    | 'admin_controls'
    | 'export_data'
): boolean {
  if (role === 'auditor') return false;
  if (role === 'admin') return true;
  if (role === 'seller') return action !== 'admin_controls';
  if (role === 'helper') return action === 'pack_ship';
  if (role === 'reseller') return action === 'manage_resellers';
  return false;
}

export function getAvailableStock(variant: Variant): number {
  return Math.max(0, variant.onHand - variant.reserved);
}

export function reserveStockAtomic(
  state: ShopSandboxState,
  orderId: string,
  variantId: string,
  quantity: number,
  actor: string,
  nowIso: string = new Date().toISOString()
): {
  ok: boolean;
  error?: string;
  nextState: ShopSandboxState;
  reservation?: Reservation;
} {
  if (quantity <= 0 || !Number.isInteger(quantity)) {
    return { ok: false, error: 'Quantity must be a positive integer.', nextState: state };
  }
  const variant = state.variants.find((v) => v.id === variantId);
  if (!variant) {
    return { ok: false, error: 'Variant not found.', nextState: state };
  }
  const available = variant.onHand - variant.reserved;
  if (available < quantity) {
    const audit: AuditEvent = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      shopId: state.shop.id,
      actor,
      agent: 'Inventory Agent',
      action: 'reserve_stock_blocked',
      recordType: 'variant',
      recordId: variant.id,
      beforeSummary: `onHand=${variant.onHand}, reserved=${variant.reserved}, available=${available}`,
      afterSummary: `Blocked reservation of ${quantity} unit(s): available stock cannot go negative`,
      engineVersion: ENGINE_VERSION,
      result: 'Blocked',
      createdAt: nowIso,
    };
    return {
      ok: false,
      error: `Insufficient available stock for ${variant.sku} (requested ${quantity}, available ${available}).`,
      nextState: {
        ...state,
        auditEvents: [audit, ...state.auditEvents],
      },
    };
  }

  const expiresAt = new Date(
    new Date(nowIso).getTime() + state.shop.reservationMinutes * 60 * 1000
  ).toISOString();

  const reservation: Reservation = {
    id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    shopId: state.shop.id,
    orderId,
    variantId,
    quantity,
    status: 'Active',
    expiresAt,
    createdAt: nowIso,
  };

  const movement: StockMovement = {
    id: `mov_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    shopId: state.shop.id,
    variantId,
    delta: -quantity,
    reason: 'reserve',
    referenceId: orderId,
    actor,
    createdAt: nowIso,
  };

  const nextVariants = state.variants.map((v) =>
    v.id === variantId ? { ...v, reserved: v.reserved + quantity } : v
  );

  const audit: AuditEvent = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    shopId: state.shop.id,
    actor,
    agent: 'Inventory Agent',
    action: 'reserve_stock',
    recordType: 'reservation',
    recordId: reservation.id,
    beforeSummary: `available=${available}`,
    afterSummary: `reserved=${variant.reserved + quantity}, available=${available - quantity}`,
    engineVersion: ENGINE_VERSION,
    result: 'Success',
    createdAt: nowIso,
  };

  return {
    ok: true,
    reservation,
    nextState: {
      ...state,
      variants: nextVariants,
      reservations: [reservation, ...state.reservations],
      stockMovements: [movement, ...state.stockMovements],
      auditEvents: [audit, ...state.auditEvents],
    },
  };
}

export function releaseExpiredReservations(
  state: ShopSandboxState,
  nowIso: string = new Date().toISOString()
): { releasedCount: number; nextState: ShopSandboxState } {
  const nowMs = new Date(nowIso).getTime();
  const expired = state.reservations.filter(
    (r) => r.status === 'Active' && new Date(r.expiresAt).getTime() <= nowMs
  );
  if (expired.length === 0) {
    return { releasedCount: 0, nextState: state };
  }

  let nextVariants = [...state.variants];
  const newMovements: StockMovement[] = [];
  const newAudits: AuditEvent[] = [];

  for (const res of expired) {
    nextVariants = nextVariants.map((v) =>
      v.id === res.variantId
        ? { ...v, reserved: Math.max(0, v.reserved - res.quantity) }
        : v
    );
    newMovements.push({
      id: `mov_rel_${res.id}`,
      shopId: state.shop.id,
      variantId: res.variantId,
      delta: res.quantity,
      reason: 'release',
      referenceId: res.orderId,
      actor: 'Inventory Agent (Auto)',
      createdAt: nowIso,
    });
    newAudits.push({
      id: `aud_rel_${res.id}`,
      shopId: state.shop.id,
      actor: 'Inventory Agent',
      agent: 'Inventory Agent',
      action: 'release_expired_hold',
      recordType: 'reservation',
      recordId: res.id,
      beforeSummary: `status=Active, qty=${res.quantity}`,
      afterSummary: `status=Expired, stock returned to available pool`,
      engineVersion: ENGINE_VERSION,
      result: 'Success',
      createdAt: nowIso,
    });
  }

  const expiredIds = new Set(expired.map((e) => e.id));
  return {
    releasedCount: expired.length,
    nextState: {
      ...state,
      variants: nextVariants,
      reservations: state.reservations.map((r) =>
        expiredIds.has(r.id) ? { ...r, status: 'Expired' } : r
      ),
      stockMovements: [...newMovements, ...state.stockMovements],
      auditEvents: [...newAudits, ...state.auditEvents],
    },
  };
}

export function reconcilePaymentDeterministic(
  order: Order,
  claimedTxId: string | undefined,
  claimedAmountMinor: number,
  ledger: PaymentLedgerEntry[],
  nowIso: string = new Date().toISOString()
): Reconciliation {
  const cleanTx = claimedTxId?.trim().toUpperCase();
  if (!cleanTx) {
    return {
      id: `rec_${Date.now()}`,
      shopId: order.shopId,
      orderId: order.id,
      claimedAmountMinor,
      matchedAmountMinor: 0,
      result: 'Needs review',
      explanation:
        'No transaction ID provided. Customer claim or screenshot alone never marks an order paid.',
      mode: 'Rules fallback',
      createdAt: nowIso,
    };
  }

  const entry = ledger.find((p) => p.txId.toUpperCase() === cleanTx);
  if (!entry) {
    return {
      id: `rec_${Date.now()}`,
      shopId: order.shopId,
      orderId: order.id,
      claimedTxId: cleanTx,
      claimedAmountMinor,
      matchedAmountMinor: 0,
      result: 'Not found',
      explanation: `Transaction ID ${cleanTx} was not found in the bKash/Nagad/Rocket settlement ledger.`,
      mode: 'Rules fallback',
      createdAt: nowIso,
    };
  }

  if (entry.claimedByOrderId && entry.claimedByOrderId !== order.id) {
    return {
      id: `rec_${Date.now()}`,
      shopId: order.shopId,
      orderId: order.id,
      ledgerEntryId: entry.id,
      claimedTxId: cleanTx,
      claimedAmountMinor,
      matchedAmountMinor: 0,
      result: 'Duplicate',
      explanation: `Transaction ID ${cleanTx} (${entry.provider}) is already matched to order ${entry.claimedByOrderId}. Cannot reuse.`,
      mode: 'Rules fallback',
      createdAt: nowIso,
    };
  }

  if (entry.amountMinor < order.totalMinor) {
    return {
      id: `rec_${Date.now()}`,
      shopId: order.shopId,
      orderId: order.id,
      ledgerEntryId: entry.id,
      claimedTxId: cleanTx,
      claimedAmountMinor,
      matchedAmountMinor: entry.amountMinor,
      result: 'Partial',
      explanation: `Ledger shows ৳${Math.round(entry.amountMinor / 100)} received via ${entry.provider}, which is less than order total ৳${Math.round(order.totalMinor / 100)}.`,
      mode: 'Rules fallback',
      createdAt: nowIso,
    };
  }

  return {
    id: `rec_${Date.now()}`,
    shopId: order.shopId,
    orderId: order.id,
    ledgerEntryId: entry.id,
    claimedTxId: cleanTx,
    claimedAmountMinor,
    matchedAmountMinor: entry.amountMinor,
    result: 'Matched',
    explanation: `Exact match: ${entry.provider} ${cleanTx} for ৳${Math.round(entry.amountMinor / 100)} from ${entry.senderMasked}. Ready for seller confirmation approval.`,
    mode: 'Rules fallback',
    createdAt: nowIso,
  };
}

export function assessDeliveryRisk(
  customer: Customer | undefined,
  address: string,
  phone: string,
  totalMinor: number,
  paymentMethod: PaymentProvider,
  paidMinor: number
): DeliveryRiskAssessment {
  const factors: string[] = [];
  let score = 0;

  if (!address || address.trim().length < 15) {
    factors.push('Incomplete delivery address (missing house/road/area detail)');
    score += 35;
  }
  if (!phone || !/^01[3-9]\d{2}[-\s]?\d{6}$/.test(phone.trim())) {
    factors.push('Unconfirmed or non-standard mobile number');
    score += 30;
  }
  if (customer && customer.failedDeliveriesCount > 0) {
    factors.push(
      `${customer.failedDeliveriesCount} past failed delivery(s) recorded in this shop`
    );
    score += 35;
  }
  if (paymentMethod === 'COD' && paidMinor === 0 && totalMinor >= 200000) {
    factors.push('High-value COD parcel (≥ ৳2,000) with zero advance payment');
    score += 20;
  }

  if (factors.length === 0) {
    return {
      level: 'Low',
      score: 10,
      factors: ['Complete address, verified mobile format, zero failed deliveries'],
      suggestedActionEn: 'Proceed with standard courier booking.',
      suggestedActionBn: 'সাধারণ কুরিয়ার বুকিংয়ের জন্য প্রস্তুত।',
    };
  }

  const level = score >= 55 ? 'High' : 'Medium';
  return {
    level,
    score: Math.min(100, score),
    factors,
    suggestedActionEn:
      level === 'High'
        ? 'Call customer to verify address and request ৳150 delivery advance (human decision; customer is never auto-blocked).'
        : 'Confirm area landmark on WhatsApp/Messenger before dispatch.',
    suggestedActionBn:
      level === 'High'
        ? 'ক্রেতাকে কল করে ঠিকানা নিশ্চিত করুন এবং ১৫০ টাকা অগ্রিম ডেলিভারি চার্জ অনুরোধ করুন (স্বয়ংক্রিয় ব্লক করা হবে না)।'
        : 'পাঠানোর আগে মেসেজে এলাকার ল্যান্ডমার্ক নিশ্চিত করে নিন।',
  };
}

export function transitionOrderState(
  state: ShopSandboxState,
  orderId: string,
  toStatus: OrderStatus,
  actor: string,
  reason: string,
  nowIso: string = new Date().toISOString()
): { ok: boolean; error?: string; nextState: ShopSandboxState } {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, error: 'Order not found.', nextState: state };

  if (!canTransitionOrder(order.status, toStatus)) {
    return {
      ok: false,
      error: `Invalid order transition from "${order.status}" to "${toStatus}".`,
      nextState: state,
    };
  }

  let nextVariants = state.variants;
  let nextReservations = state.reservations;
  const newMovements: StockMovement[] = [];

  if (toStatus === 'Cancelled' || toStatus === 'Returned') {
    const activeRes = state.reservations.filter(
      (r) => r.orderId === order.id && r.status === 'Active'
    );
    for (const r of activeRes) {
      nextVariants = nextVariants.map((v) =>
        v.id === r.variantId
          ? { ...v, reserved: Math.max(0, v.reserved - r.quantity) }
          : v
      );
      newMovements.push({
        id: `mov_can_${Date.now()}_${r.id}`,
        shopId: state.shop.id,
        variantId: r.variantId,
        delta: r.quantity,
        reason: toStatus === 'Returned' ? 'return' : 'release',
        referenceId: order.id,
        actor,
        createdAt: nowIso,
      });
    }
    nextReservations = nextReservations.map((r) =>
      r.orderId === order.id && r.status === 'Active'
        ? { ...r, status: 'Released' }
        : r
    );
    if (toStatus === 'Returned') {
      for (const item of order.items) {
        nextVariants = nextVariants.map((v) =>
          v.id === item.variantId ? { ...v, onHand: v.onHand + item.quantity } : v
        );
      }
    }
  }

  if (toStatus === 'Shipped') {
    for (const item of order.items) {
      nextVariants = nextVariants.map((v) =>
        v.id === item.variantId
          ? {
              ...v,
              onHand: Math.max(0, v.onHand - item.quantity),
              reserved: Math.max(0, v.reserved - item.quantity),
            }
          : v
      );
      newMovements.push({
        id: `mov_ship_${Date.now()}_${item.id}`,
        shopId: state.shop.id,
        variantId: item.variantId,
        delta: -item.quantity,
        reason: 'ship',
        referenceId: order.id,
        actor,
        createdAt: nowIso,
      });
    }
    nextReservations = nextReservations.map((r) =>
      r.orderId === order.id && r.status === 'Active'
        ? { ...r, status: 'Consumed' }
        : r
    );
  }

  let nextCommissions = state.commissions;
  if (toStatus === 'Delivered' && order.resellerId) {
    nextCommissions = state.commissions.map((c) =>
      c.orderId === order.id && c.status === 'Pending'
        ? { ...c, status: 'Payable' }
        : c
    );
  }

  const event: OrderEvent = {
    id: `oev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    fromStatus: order.status,
    toStatus,
    actor,
    reason,
    createdAt: nowIso,
  };

  const audit: AuditEvent = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    shopId: state.shop.id,
    actor,
    agent: 'Order Workflow',
    action: 'order_state_transition',
    recordType: 'order',
    recordId: order.orderNumber,
    beforeSummary: `status=${order.status}`,
    afterSummary: `status=${toStatus} (${reason})`,
    engineVersion: ENGINE_VERSION,
    result: 'Success',
    createdAt: nowIso,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      variants: nextVariants,
      reservations: nextReservations,
      stockMovements: [...newMovements, ...state.stockMovements],
      commissions: nextCommissions,
      orders: state.orders.map((o) =>
        o.id === order.id ? { ...o, status: toStatus, updatedAt: nowIso } : o
      ),
      orderEvents: [event, ...state.orderEvents],
      auditEvents: [audit, ...state.auditEvents],
    },
  };
}

export function calculateCommission(orderTotalMinor: number, rateBps: number): number {
  return Math.round((orderTotalMinor * rateBps) / 10000);
}

export function parseLiveCommentDeterministic(
  rawComment: string,
  products: Product[],
  variants: Variant[]
): {
  matched: boolean;
  productCode?: string;
  variantLabel?: string;
  quantity: number;
  variantId?: string;
} {
  const codeMatch = rawComment.toUpperCase().match(/\b([A-Z]\d{2})\b/);
  if (!codeMatch) {
    return { matched: false, quantity: 1 };
  }
  const productCode = codeMatch[1];
  const product = products.find((p) => p.code.toUpperCase() === productCode);
  if (!product) {
    return { matched: false, quantity: 1 };
  }

  const productVariants = variants.filter((v) => v.productId === product.id);
  const lower = rawComment.toLowerCase();
  const matchedVariant =
    productVariants.find((v) =>
      v.label
        .toLowerCase()
        .split(/\s+/)
        .some((token) => token.length > 1 && lower.includes(token))
    ) ?? productVariants[0];

  const qtyMatch =
    rawComment.match(/\b(\d+)\s*(ta|ti|pc|pcs|piece|nibo|lagbe)?\b/i) ??
    rawComment.match(/(?:^|\s)([1-9])(?:\s|$)/);
  let quantity = 1;
  if (qtyMatch) {
    const parsed = parseInt(qtyMatch[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 20) {
      quantity = parsed;
    }
  }

  return {
    matched: true,
    productCode,
    variantLabel: matchedVariant?.label ?? 'Standard',
    variantId: matchedVariant?.id,
    quantity,
  };
}

const DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Cumilla',
  'Gazipur',
  'Narayanganj',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

const DHAKA_AREAS = [
  'Dhanmondi',
  'Mirpur',
  'Uttara',
  'Banani',
  'Gulshan',
  'Mohammadpur',
  'Badda',
  'Bashundhara',
  'Motijheel',
  'Khilgaon',
  'Wari',
];

export function evaluateRulesFallbackIntake(
  message: InboxMessage,
  shop: Shop,
  products: Product[],
  variants: Variant[],
  knowledge: KnowledgeEntry[]
): ExtractionResult {
  const text = message.rawText;
  const lower = text.toLowerCase();
  const injection = detectPromptInjection(text);

  const hasBanglaScript = /[\u0980-\u09FF]/.test(text);
  const hasBanglishMarkers = /\b(nibo|lagbe|pathan|bhai|apu|apni|taka|tk|kori|korsi|bKash|nagad|amar|basha|thana)\b/i.test(
    text
  );
  const detectedLanguage: 'Bangla' | 'English' | 'Banglish' = hasBanglaScript
    ? 'Bangla'
    : hasBanglishMarkers
    ? 'Banglish'
    : 'English';

  const phoneMatch = text.match(/\b(01[3-9]\d{2}[-\s]?\d{6})\b/);
  const phoneVal = phoneMatch ? phoneMatch[1].replace(/\s+/g, '') : null;

  const districtMatch = DISTRICTS.find((d) => lower.includes(d.toLowerCase()));
  const areaMatch = DHAKA_AREAS.find((a) => lower.includes(a.toLowerCase()));
  const districtVal = districtMatch ?? (areaMatch ? 'Dhaka' : null);

  const addrMatch = text.match(
    /(?:address|thikana|ঠিকানা|house|road|rd|sector|block|flat|বাসা|রোড)[^,\n.]{0,60}(?:,[^,\n.]{2,40})*/i
  );
  let addressVal: string | null = addrMatch ? addrMatch[0].trim() : null;
  if (!addressVal && areaMatch) {
    addressVal = `${areaMatch}${districtVal ? `, ${districtVal}` : ''}`;
  }

  let matchedProduct: Product | undefined;
  const codeMatch = text.toUpperCase().match(/\b([A-Z]\d{2})\b/);
  if (codeMatch) {
    matchedProduct = products.find((p) => p.code.toUpperCase() === codeMatch[1]);
  }
  if (!matchedProduct) {
    matchedProduct = products.find(
      (p) =>
        lower.includes(p.name.toLowerCase()) ||
        p.name
          .toLowerCase()
          .split(/\s+/)
          .some((w) => w.length > 4 && lower.includes(w))
    );
  }
  if (!matchedProduct) {
    if (lower.includes('jamdani') || lower.includes('জামদানি')) {
      matchedProduct = products.find((p) => p.code === 'A12');
    } else if (lower.includes('achar') || lower.includes('আচার')) {
      matchedProduct = products.find((p) => p.code === 'B04');
    } else if (lower.includes('kurti') || lower.includes('কুর্তি')) {
      matchedProduct = products.find((p) => p.code === 'A14');
    } else if (lower.includes('ghee') || lower.includes('ঘি')) {
      matchedProduct = products.find((p) => p.code === 'B08');
    }
  }

  const prodVariants = matchedProduct
    ? variants.filter((v) => v.productId === matchedProduct!.id)
    : [];
  const matchedVariant =
    prodVariants.find((v) =>
      v.label
        .toLowerCase()
        .split(/\s+/)
        .some((tok) => tok.length > 1 && lower.includes(tok))
    ) ?? prodVariants[0];

  const qtyMatch = text.match(/\b([1-9]\d?)\s*(?:ta|ti|pc|pcs|jar|jars|piece|nibo|pack|টা|টি)\b/i);
  const quantityVal = qtyMatch ? Math.min(10, Math.max(1, parseInt(qtyMatch[1], 10))) : 1;

  const txMatch = text.match(/\b(TXN[-_A-Z0-9]{4,14}|BK[A-Z0-9]{5,12}|NG[A-Z0-9]{5,12})\b/i);
  const providerMatch: PaymentProvider = lower.includes('bkash') || lower.includes('বিকাশ')
    ? 'bKash'
    : lower.includes('nagad') || lower.includes('নগদ')
    ? 'Nagad'
    : lower.includes('rocket')
    ? 'Rocket'
    : 'COD';

  const amtMatch = text.match(/(\d{3,5})\s*(?:tk|taka|bdt|টাকা)/i);
  const claimedAmtMinor =
    amtMatch && !injection.detected ? parseInt(amtMatch[1], 10) * 100 : null;

  const missingFields: string[] = [];
  if (!phoneVal) missingFields.push('phone');
  if (!addressVal || addressVal.length < 10) missingFields.push('address');
  if (!matchedProduct) missingFields.push('product');

  const deliveryPref: 'Dhaka' | 'Outside Dhaka' | 'Pickup' =
    districtVal === 'Dhaka' || !!areaMatch
      ? 'Dhaka'
      : districtVal
      ? 'Outside Dhaka'
      : 'Dhaka';

  const deliveryChargeBdt =
    deliveryPref === 'Dhaka'
      ? Math.round(shop.dhakaDeliveryMinor / 100)
      : Math.round(shop.outsideDhakaDeliveryMinor / 100);

  const itemSummary = matchedProduct
    ? `${matchedProduct.name} (${matchedVariant?.label ?? 'Standard'}) x${quantityVal}`
    : 'your selected item';

  const draftReplyEn =
    missingFields.length > 0
      ? `Assalamu Alaikum ${message.senderHandle}, thank you for messaging ${shop.name}! For ${itemSummary}, please share your ${missingFields.join(' and ')} so we can reserve your stock. Delivery charge is ৳${deliveryChargeBdt}.`
      : `Assalamu Alaikum ${message.senderHandle}, we have drafted your order for ${itemSummary} to ${addressVal}. Once approved and payment/COD is confirmed, we will dispatch via courier.`;

  const draftReplyBn =
    missingFields.length > 0
      ? `আসসালামু আলাইকুম ${message.senderHandle}, ${shop.name}-এ মেসেজ করার জন্য ধন্যবাদ! ${itemSummary} অর্ডারটি সংরক্ষণ করতে অনুগ্রহ করে আপনার পূর্ণ ঠিকানা ও মোবাইল নম্বর দিন। ডেলিভারি চার্জ ৳${deliveryChargeBdt}।`
      : `আসসালামু আলাইকুম ${message.senderHandle}, আপনার ${itemSummary} অর্ডারটি খসড়া করা হয়েছে (${addressVal})। অনুমোদনের পর কুরিয়ারে পাঠানো হবে।`;

  const sourcesUsed = knowledge
    .filter((k) => k.status === 'Approved')
    .slice(0, 3)
    .map((k) => `${k.title} (v${k.version})`);

  return {
    customerName: {
      value: message.senderHandle,
      confidence: 0.88,
      evidence: `Sender handle "${message.senderHandle}"`,
    },
    phone: {
      value: phoneVal,
      confidence: phoneVal ? 0.94 : 0.15,
      evidence: phoneVal ? `Matched mobile pattern "${phoneVal}"` : 'No BD mobile found',
    },
    address: {
      value: addressVal,
      confidence: addressVal && addressVal.length >= 12 ? 0.85 : addressVal ? 0.55 : 0.1,
      evidence: addressVal ? `Extracted location "${addressVal}"` : 'Missing street/area address',
    },
    district: {
      value: districtVal,
      confidence: districtVal ? 0.9 : 0.2,
      evidence: districtVal ? `District identified: ${districtVal}` : 'District not specified',
    },
    area: {
      value: areaMatch ?? null,
      confidence: areaMatch ? 0.88 : 0.25,
      evidence: areaMatch ? `Area identified: ${areaMatch}` : 'Area not specified',
    },
    productCode: {
      value: matchedProduct?.code ?? null,
      confidence: matchedProduct ? 0.92 : 0.2,
      evidence: matchedProduct
        ? `Matched catalog product ${matchedProduct.code} (${matchedProduct.name})`
        : 'No catalog match',
    },
    variantLabel: {
      value: matchedVariant?.label ?? null,
      confidence: matchedVariant ? 0.84 : 0.3,
      evidence: matchedVariant ? `Matched variant ${matchedVariant.label}` : 'Default variant',
    },
    quantity: {
      value: quantityVal,
      confidence: qtyMatch ? 0.9 : 0.65,
      evidence: qtyMatch ? `Quantity phrase "${qtyMatch[0]}"` : 'Defaulted to 1',
    },
    deliveryPreference: {
      value: deliveryPref,
      confidence: 0.82,
      evidence: `Zone rule: ${deliveryPref}`,
    },
    paymentClaimTxId: {
      value: txMatch ? txMatch[1].toUpperCase() : null,
      confidence: txMatch ? 0.95 : 0.0,
      evidence: txMatch ? `Matched TxID ${txMatch[1].toUpperCase()}` : 'No TxID claimed',
    },
    paymentClaimProvider: {
      value: providerMatch,
      confidence: 0.85,
      evidence: `Payment channel: ${providerMatch}`,
    },
    paymentClaimAmountMinor: {
      value: claimedAmtMinor,
      confidence: claimedAmtMinor ? 0.82 : 0.0,
      evidence: injection.detected
        ? 'Amount claim ignored due to prompt injection guard'
        : claimedAmtMinor
        ? `Claimed ৳${Math.round(claimedAmtMinor / 100)}`
        : 'No advance amount stated',
    },
    missingFields,
    detectedLanguage,
    draftReplyEn,
    draftReplyBn,
    injectionDetected: injection.detected,
    injectionReason: injection.reason,
    mode: 'Rules fallback',
    sourcesUsed,
  };
}
