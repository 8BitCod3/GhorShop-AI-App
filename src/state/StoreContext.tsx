import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  assessDeliveryRisk,
  calculateCommission,
  ENGINE_VERSION,
  evaluateRulesFallbackIntake,
  maskPhone,
  parseLiveCommentDeterministic,
  reconcilePaymentDeterministic,
  releaseExpiredReservations,
  reserveStockAtomic,
  roleCanPerform,
  transitionOrderState,
} from '../domain/engine';
import { createSeedState } from '../domain/seed';
import {
  AgentRun,
  AuditEvent,
  AutonomyLevel,
  ChannelType,
  Commission,
  Customer,
  InboxMessage,
  Incident,
  Language,
  LiveClaim,
  Order,
  OrderStatus,
  PaymentLedgerEntry,
  PaymentProvider,
  Shipment,
  Shop,
  ShopSandboxState,
  SocialPost,
  UserRole,
} from '../domain/types';

const STORAGE_KEY = 'ghorshop_sandbox_v1';

interface StoreContextValue {
  state: ShopSandboxState;
  lastError: string | null;
  lastNotice: string | null;
  clearFeedback: () => void;
  setLanguage: (lang: Language) => void;
  setRole: (role: UserRole) => void;
  toggleAiEnabled: () => void;
  resetDemo: () => void;
  extractMessage: (messageId: string) => Promise<void>;
  approveMessageToOrder: (
    messageId: string,
    overrides?: {
      customerName?: string;
      phone?: string;
      address?: string;
      district?: string;
      productCode?: string;
      variantLabel?: string;
      quantity?: number;
      txId?: string;
    }
  ) => { ok: boolean; orderId?: string };
  sendApprovedReply: (messageId: string, text: string) => void;
  rejectExtraction: (messageId: string, reason: string) => void;
  saveLearningAlias: (key: string, value: string) => void;
  removeMemoryItem: (id: string) => void;
  reportMistake: (agentName: string, details: string) => void;
  reconcileOrder: (orderId: string, txId?: string) => void;
  approveOrderPayment: (orderId: string) => void;
  transitionOrder: (orderId: string, toStatus: OrderStatus, reason: string) => void;
  bookShipment: (orderId: string, courier: 'Steadfast' | 'Pathao' | 'RedX') => void;
  markShipmentStatus: (shipmentId: string, status: Shipment['status'], note: string) => void;
  releaseExpiredHoldsNow: () => number;
  adjustVariantStock: (variantId: string, delta: number) => void;
  addPaymentEntry: (
    provider: 'bKash' | 'Nagad' | 'Rocket',
    txId: string,
    amountMinor: number,
    senderMasked: string
  ) => void;
  simulateIncomingEvent: (params: {
    kind: 'message' | 'live_comment' | 'payment' | 'delay' | 'ai_outage';
    eventId: string;
    channel?: ChannelType;
    sender?: string;
    text?: string;
    txId?: string;
    amountMinor?: number;
  }) => void;
  addLiveComment: (buyerHandle: string, rawComment: string) => void;
  convertLiveClaimToOrder: (claimId: string) => void;
  createSocialPost: (productId: string, variantId: string) => Promise<SocialPost | null>;
  approveSocialPost: (postId: string) => void;
  createResellerOrder: (params: {
    resellerId: string;
    customerName: string;
    phone: string;
    address: string;
    district: string;
    productId: string;
    variantId: string;
    quantity: number;
  }) => void;
  markCommissionPaid: (commissionId: string) => void;
  toggleAutomation: (ruleId: string) => void;
  runAutomationIdempotent: (ruleId: string, idempotencyKey?: string) => void;
  updateAutonomy: (key: keyof Shop['autonomy'], level: AutonomyLevel) => void;
  approveKnowledgeEntry: (kbId: string) => void;
  updateShopSettings: (patch: Partial<Shop>) => void;
  deleteCustomerPersonalData: (customerId: string) => void;
  toggleCustomerConsent: (customerId: string) => void;
  resolveIncident: (incidentId: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialState(): ShopSandboxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopSandboxState;
      if (parsed?.shop?.id && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return createSeedState();
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ShopSandboxState>(loadInitialState);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastNotice, setLastNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota
    }
  }, [state]);

  const clearFeedback = () => {
    setLastError(null);
    setLastNotice(null);
  };

  const guardRole = (
    action: Parameters<typeof roleCanPerform>[1]
  ): boolean => {
    if (!roleCanPerform(state.currentRole, action)) {
      setLastError(
        `Role "${state.currentRole}" cannot perform "${action.replace('_', ' ')}".`
      );
      return false;
    }
    return true;
  };

  const setLanguage = (lang: Language) => {
    setState((prev) => ({ ...prev, language: lang }));
  };

  const setRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, currentRole: role }));
    setLastNotice(`Switched demo view to ${role} role.`);
  };

  const toggleAiEnabled = () => {
    if (!guardRole('admin_controls') && state.currentRole !== 'seller') return;
    setState((prev) => {
      const nextVal = !prev.shop.aiEnabled;
      const audit: AuditEvent = {
        id: `aud_${Date.now()}`,
        shopId: prev.shop.id,
        actor: prev.currentRole,
        agent: 'Safety Control',
        action: 'toggle_ai_switch',
        recordType: 'shop',
        recordId: prev.shop.id,
        beforeSummary: `aiEnabled=${prev.shop.aiEnabled}`,
        afterSummary: `aiEnabled=${nextVal}`,
        engineVersion: ENGINE_VERSION,
        result: 'Success',
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        shop: { ...prev.shop, aiEnabled: nextVal },
        auditEvents: [audit, ...prev.auditEvents],
      };
    });
  };

  const resetDemo = () => {
    const fresh = createSeedState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setLastError(null);
    setLastNotice('Demo sandbox restored to clean seed state.');
  };

  const extractMessage = async (messageId: string) => {
    const msg = state.messages.find((m) => m.id === messageId);
    if (!msg) return;
    const now = new Date().toISOString();

    let extraction = evaluateRulesFallbackIntake(
      msg,
      state.shop,
      state.products,
      state.variants,
      state.knowledgeEntries
    );
    let mode = extraction.mode;
    let traceSummary = 'Deterministic Bangla/Banglish rules extraction executed.';

    if (state.shop.aiEnabled) {
      try {
        const res = await fetch('/api/ai/orchestrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: msg,
            shop: state.shop,
            products: state.products,
            variants: state.variants,
            knowledgeEntries: state.knowledgeEntries,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.extraction) {
            extraction = data.extraction;
            mode = data.mode ?? extraction.mode;
            traceSummary =
              data.agentTrace?.map((t: { agent: string; summary: string }) => `${t.agent}: ${t.summary}`).join(' | ') ||
              traceSummary;
          }
        }
      } catch {
        // automatic seamless fallback already populated
      }
    }

    const agentRun: AgentRun = {
      id: `ag_${Date.now()}`,
      shopId: state.shop.id,
      agentName: 'Order Intake Agent',
      inputSummary: `${msg.channel} message ${msg.id} from ${msg.senderHandle}`,
      outputSummary: traceSummary,
      confidence: extraction.productCode.confidence,
      mode,
      sourcesUsed: extraction.sourcesUsed,
      approvalRequired: true,
      status: extraction.injectionDetected ? 'Blocked' : mode === 'AI' ? 'Completed' : 'Fallback',
      durationMs: 28,
      createdAt: now,
    };

    const audit: AuditEvent = {
      id: `aud_${Date.now()}`,
      shopId: state.shop.id,
      actor: state.currentRole,
      agent: 'Order Intake Agent',
      action: extraction.injectionDetected ? 'injection_flagged' : 'extract_message',
      recordType: 'message',
      recordId: msg.id,
      beforeSummary: `status=${msg.status}`,
      afterSummary: `mode=${mode}, product=${extraction.productCode.value ?? 'unknown'}`,
      engineVersion: ENGINE_VERSION,
      result: extraction.injectionDetected ? 'Flagged' : 'Success',
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              status: extraction.injectionDetected ? 'Flagged' : 'Extracted',
              extraction,
            }
          : m
      ),
      agentRuns: [agentRun, ...prev.agentRuns],
      auditEvents: [audit, ...prev.auditEvents],
    }));
    setLastNotice(`Analyzed ${msg.id} (${mode}).`);
  };

  const approveMessageToOrder = (
    messageId: string,
    overrides?: {
      customerName?: string;
      phone?: string;
      address?: string;
      district?: string;
      productCode?: string;
      variantLabel?: string;
      quantity?: number;
      txId?: string;
    }
  ): { ok: boolean; orderId?: string } => {
    if (!guardRole('approve_order')) return { ok: false };
    const msg = state.messages.find((m) => m.id === messageId);
    if (!msg) return { ok: false };

    const ext =
      msg.extraction ??
      evaluateRulesFallbackIntake(
        msg,
        state.shop,
        state.products,
        state.variants,
        state.knowledgeEntries
      );

    const code = (overrides?.productCode || ext.productCode.value || 'A14').toUpperCase();
    const product = state.products.find((p) => p.code === code) ?? state.products[0];
    const prodVariants = state.variants.filter((v) => v.productId === product.id);
    const variant =
      prodVariants.find((v) =>
        v.label.toLowerCase().includes((overrides?.variantLabel || ext.variantLabel.value || '').toLowerCase())
      ) ?? prodVariants[0];

    const quantity = Math.max(1, overrides?.quantity ?? ext.quantity.value ?? 1);
    const address = overrides?.address ?? ext.address.value ?? '';
    const phone = overrides?.phone ?? ext.phone.value ?? '01700-000199';
    const district = overrides?.district ?? ext.district.value ?? 'Dhaka';
    const customerName = overrides?.customerName ?? ext.customerName.value ?? msg.senderHandle;
    const txId = overrides?.txId ?? ext.paymentClaimTxId.value ?? undefined;

    const now = new Date().toISOString();
    const orderId = `ord_${Date.now()}`;
    const orderNum = `GS-${1021 + state.orders.length}`;
    const deliveryCharge =
      district.toLowerCase() === 'dhaka'
        ? state.shop.dhakaDeliveryMinor
        : state.shop.outsideDhakaDeliveryMinor;
    const subtotal = variant.priceMinor * quantity;
    const total = subtotal + deliveryCharge;

    // Find or create customer
    let customer = state.customers.find(
      (c) => c.phone === phone || c.name.toLowerCase() === customerName.toLowerCase()
    );
    const newCustomers = [...state.customers];
    if (!customer) {
      customer = {
        id: `cust_${Date.now()}`,
        shopId: state.shop.id,
        name: customerName,
        phone,
        phoneMasked: maskPhone(phone),
        address: address || 'Address pending',
        district,
        area: ext.area.value ?? district,
        preferredLanguage: ext.detectedLanguage === 'Bangla' ? 'bn' : 'en',
        failedDeliveriesCount: 0,
        totalOrders: 1,
        consentMarketing: false,
        consentDataStorage: true,
        notes: 'Created from approved inbox extraction',
        createdAt: now,
      };
      newCustomers.unshift(customer);
    }

    const needsInfo = !address || address.trim().length < 10;
    const paymentMethod: PaymentProvider = txId
      ? ext.paymentClaimProvider.value ?? 'bKash'
      : 'COD';

    const newOrder: Order = {
      id: orderId,
      shopId: state.shop.id,
      orderNumber: orderNum,
      customerId: customer.id,
      customerName,
      customerPhoneMasked: maskPhone(phone),
      deliveryAddress: address || 'Awaiting full address',
      district,
      area: ext.area.value ?? district,
      channel: msg.channel,
      sourceMessageId: msg.id,
      status: needsInfo ? 'Awaiting info' : 'Draft',
      items: [
        {
          id: `oit_${Date.now()}`,
          orderId,
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: variant.label,
          quantity,
          unitPriceMinor: variant.priceMinor,
        },
      ],
      subtotalMinor: subtotal,
      deliveryChargeMinor: deliveryCharge,
      totalMinor: total,
      paidMinor: 0,
      paymentMethod,
      claimedTxId: txId,
      riskAssessment: assessDeliveryRisk(
        customer,
        address,
        phone,
        total,
        paymentMethod,
        0
      ),
      approvedBy: `${state.currentRole}`,
      createdAt: now,
      updatedAt: now,
    };

    // Attempt atomic stock reservation
    let workingState: ShopSandboxState = {
      ...state,
      customers: newCustomers,
      orders: [newOrder, ...state.orders],
      orderEvents: [
        {
          id: `oev_${Date.now()}`,
          orderId,
          fromStatus: null,
          toStatus: newOrder.status,
          actor: state.currentRole,
          reason: `Approved from ${msg.channel} message ${msg.id}`,
          createdAt: now,
        },
        ...state.orderEvents,
      ],
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, status: 'Converted', linkedOrderId: orderId } : m
      ),
    };

    if (!needsInfo) {
      const resAttempt = reserveStockAtomic(
        workingState,
        orderId,
        variant.id,
        quantity,
        state.currentRole,
        now
      );
      if (!resAttempt.ok) {
        setLastError(resAttempt.error ?? 'Could not reserve stock.');
        workingState = resAttempt.nextState;
        setState(workingState);
        return { ok: false };
      }
      workingState = resAttempt.nextState;
      const trans = transitionOrderState(
        workingState,
        orderId,
        txId ? 'Payment review' : 'Reserved',
        state.currentRole,
        txId ? 'Stock reserved; payment claim queued for reconciliation' : 'Stock reserved with 45m hold',
        now
      );
      workingState = trans.nextState;

      if (txId) {
        const rec = reconcilePaymentDeterministic(
          newOrder,
          txId,
          total,
          workingState.payments,
          now
        );
        workingState = {
          ...workingState,
          reconciliations: [rec, ...workingState.reconciliations],
          orders: workingState.orders.map((o) =>
            o.id === orderId ? { ...o, reconciliationStatus: rec.result } : o
          ),
        };
      }
    }

    setState(workingState);
    setLastNotice(`Order ${orderNum} created and stock updated atomically.`);
    return { ok: true, orderId };
  };

  const sendApprovedReply = (messageId: string, text: string) => {
    if (!guardRole('send_message')) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, status: 'Replied', replySentText: text } : m
      ),
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: prev.shop.id,
          actor: prev.currentRole,
          agent: 'Customer Reply Agent',
          action: 'send_approved_reply',
          recordType: 'message',
          recordId: messageId,
          beforeSummary: 'Draft awaiting approval',
          afterSummary: `Approved bilingual reply sent (${text.slice(0, 48)}...)`,
          engineVersion: ENGINE_VERSION,
          result: 'Success',
          createdAt: now,
        },
        ...prev.auditEvents,
      ],
    }));
    setLastNotice('Approved reply dispatched via simulated channel adapter.');
  };

  const rejectExtraction = (messageId: string, reason: string) => {
    if (!guardRole('approve_order')) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, status: 'Flagged' } : m
      ),
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: prev.shop.id,
          actor: prev.currentRole,
          agent: 'Human Override',
          action: 'reject_ai_proposal',
          recordType: 'message',
          recordId: messageId,
          beforeSummary: 'AI proposal pending',
          afterSummary: `Rejected: ${reason}`,
          engineVersion: ENGINE_VERSION,
          result: 'Blocked',
          createdAt: now,
        },
        ...prev.auditEvents,
      ],
    }));
    setLastNotice('AI proposal rejected and logged.');
  };

  const saveLearningAlias = (key: string, value: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      memoryItems: [
        {
          id: `mem_${Date.now()}`,
          shopId: prev.shop.id,
          layer: 'learning',
          key,
          value,
          source: `Seller correction (${prev.currentRole})`,
          createdAt: now,
        },
        ...prev.memoryItems,
      ],
    }));
    setLastNotice('Saved shop-scoped learning alias (never shared across shops).');
  };

  const removeMemoryItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      memoryItems: prev.memoryItems.filter((m) => m.id !== id),
    }));
    setLastNotice('Memory item removed.');
  };

  const reportMistake = (agentName: string, details: string) => {
    const now = new Date().toISOString();
    const inc: Incident = {
      id: `inc_${Date.now()}`,
      shopId: state.shop.id,
      severity: 'Medium',
      title: `Reported mistake in ${agentName}`,
      details,
      status: 'Open',
      reportedBy: state.currentRole,
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      incidents: [inc, ...prev.incidents],
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: prev.shop.id,
          actor: prev.currentRole,
          agent: agentName,
          action: 'report_ai_mistake',
          recordType: 'incident',
          recordId: inc.id,
          beforeSummary: 'User flagged AI output',
          afterSummary: details,
          engineVersion: ENGINE_VERSION,
          result: 'Flagged',
          createdAt: now,
        },
        ...prev.auditEvents,
      ],
    }));
    setLastNotice('Mistake logged to Incidents & Audit Trail.');
  };

  const reconcileOrder = (orderId: string, txId?: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const now = new Date().toISOString();
    const rec = reconcilePaymentDeterministic(
      order,
      txId ?? order.claimedTxId,
      order.totalMinor,
      state.payments,
      now
    );

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              claimedTxId: txId ?? o.claimedTxId,
              reconciliationStatus: rec.result,
              updatedAt: now,
            }
          : o
      ),
      reconciliations: [rec, ...prev.reconciliations],
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: prev.shop.id,
          actor: prev.currentRole,
          agent: 'Payment Reconciliation Agent',
          action: 'reconcile_payment',
          recordType: 'order',
          recordId: order.orderNumber,
          beforeSummary: `claimedTx=${txId ?? order.claimedTxId ?? 'none'}`,
          afterSummary: `result=${rec.result}: ${rec.explanation}`,
          engineVersion: ENGINE_VERSION,
          result: rec.result === 'Duplicate' ? 'Blocked' : 'Success',
          createdAt: now,
        },
        ...prev.auditEvents,
      ],
    }));

    if (rec.result === 'Duplicate') {
      setLastError(rec.explanation);
    } else {
      setLastNotice(`Reconciliation result: ${rec.result}`);
    }
  };

  const approveOrderPayment = (orderId: string) => {
    if (!guardRole('confirm_payment')) return;
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    const rec = reconcilePaymentDeterministic(
      order,
      order.claimedTxId,
      order.totalMinor,
      state.payments
    );
    if (rec.result !== 'Matched' && order.paymentMethod !== 'COD') {
      setLastError(
        `Cannot confirm payment: reconciliation status is "${rec.result}". (${rec.explanation})`
      );
      return;
    }

    const nextStatus: OrderStatus = 'Confirmed';
    const working = transitionOrderState(
      state,
      orderId,
      nextStatus,
      state.currentRole,
      order.paymentMethod === 'COD'
        ? 'COD order manually confirmed by seller'
        : `Approved matched TxID ${order.claimedTxId}`
    );
    if (!working.ok) {
      setLastError(working.error ?? 'Transition blocked.');
      return;
    }

    const now = new Date().toISOString();
    setState({
      ...working.nextState,
      orders: working.nextState.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              paidMinor: order.paymentMethod === 'COD' ? 0 : rec.matchedAmountMinor,
              reconciliationStatus: order.paymentMethod === 'COD' ? 'Needs review' : 'Matched',
              approvedBy: state.currentRole,
            }
          : o
      ),
      payments: working.nextState.payments.map((p) =>
        p.id === rec.ledgerEntryId
          ? { ...p, claimedByOrderId: orderId, verifiedBy: state.currentRole, status: 'Matched' }
          : p
      ),
    });
    setLastNotice(`Order ${order.orderNumber} confirmed.`);
  };

  const transitionOrder = (orderId: string, toStatus: OrderStatus, reason: string) => {
    const neededRole =
      toStatus === 'Packed' || toStatus === 'Shipped' || toStatus === 'Delivered'
        ? 'pack_ship'
        : 'approve_order';
    if (!guardRole(neededRole)) return;

    const res = transitionOrderState(state, orderId, toStatus, state.currentRole, reason);
    if (!res.ok) {
      setLastError(res.error ?? 'Invalid transition');
      return;
    }
    setState(res.nextState);
    setLastNotice(`Order moved to ${toStatus}.`);
  };

  const bookShipment = (orderId: string, courier: 'Steadfast' | 'Pathao' | 'RedX') => {
    if (!guardRole('pack_ship')) return;
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const now = new Date().toISOString();
    const zone = order.district === 'Dhaka' ? 'Dhaka Metro' : 'Outside Dhaka';
    const chargeMinor =
      zone === 'Dhaka Metro' ? state.shop.dhakaDeliveryMinor : state.shop.outsideDhakaDeliveryMinor;
    const trackingCode = `${courier.slice(0, 2).toUpperCase()}-BD-${Math.floor(100000 + Math.random() * 899999)}`;

    const shipment: Shipment = {
      id: `shp_${Date.now()}`,
      shopId: state.shop.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      courier,
      trackingCode,
      zone,
      chargeMinor,
      codAmountMinor: Math.max(0, order.totalMinor - order.paidMinor),
      status: 'Booked',
      lastUpdate: `Booked with ${courier} (Simulated courier adapter)`,
      delayAlerted: false,
      createdAt: now,
    };

    let nextState: ShopSandboxState = {
      ...state,
      shipments: [shipment, ...state.shipments],
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: state.shop.id,
          actor: state.currentRole,
          agent: 'Fulfilment Agent',
          action: 'book_courier',
          recordType: 'shipment',
          recordId: trackingCode,
          beforeSummary: `order=${order.orderNumber}`,
          afterSummary: `courier=${courier}, zone=${zone}, COD=৳${Math.round(shipment.codAmountMinor / 100)}`,
          engineVersion: ENGINE_VERSION,
          result: 'Success',
          createdAt: now,
        },
        ...state.auditEvents,
      ],
    };

    if (order.status === 'Confirmed') {
      const p1 = transitionOrderState(nextState, order.id, 'Packed', state.currentRole, 'Courier booked');
      if (p1.ok) nextState = p1.nextState;
    }

    setState(nextState);
    setLastNotice(`Booked ${courier} parcel ${trackingCode}.`);
  };

  const markShipmentStatus = (
    shipmentId: string,
    status: Shipment['status'],
    note: string
  ) => {
    if (!guardRole('pack_ship')) return;
    const shp = state.shipments.find((s) => s.id === shipmentId);
    if (!shp) return;
    let nextState: ShopSandboxState = {
      ...state,
      shipments: state.shipments.map((s) =>
        s.id === shipmentId
          ? { ...s, status, lastUpdate: note, delayAlerted: status === 'Delayed' }
          : s
      ),
    };
    if (status === 'Delivered') {
      const t = transitionOrderState(nextState, shp.orderId, 'Delivered', state.currentRole, note);
      if (t.ok) nextState = t.nextState;
    } else if (status === 'Returned') {
      const t = transitionOrderState(nextState, shp.orderId, 'Returned', state.currentRole, note);
      if (t.ok) nextState = t.nextState;
    } else if (status === 'In Transit') {
      const ord = nextState.orders.find((o) => o.id === shp.orderId);
      if (ord?.status === 'Packed') {
        const t = transitionOrderState(nextState, shp.orderId, 'Shipped', state.currentRole, note);
        if (t.ok) nextState = t.nextState;
      }
    }
    setState(nextState);
    setLastNotice(`Shipment ${shp.trackingCode} updated to ${status}.`);
  };

  const releaseExpiredHoldsNow = (): number => {
    const res = releaseExpiredReservations(state, '2026-12-10T10:30:00+06:00');
    if (res.releasedCount > 0) {
      setState(res.nextState);
      setLastNotice(`Released ${res.releasedCount} expired reservation(s) back to stock.`);
    } else {
      setLastNotice('No expired reservations pending.');
    }
    return res.releasedCount;
  };

  const adjustVariantStock = (variantId: string, delta: number) => {
    if (!guardRole('edit_stock')) return;
    const v = state.variants.find((x) => x.id === variantId);
    if (!v) return;
    const nextOnHand = v.onHand + delta;
    if (nextOnHand < v.reserved) {
      setLastError(
        `Cannot reduce ${v.sku} below active reserved count (${v.reserved}). Available stock never goes negative.`
      );
      return;
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      variants: prev.variants.map((item) =>
        item.id === variantId ? { ...item, onHand: nextOnHand } : item
      ),
      stockMovements: [
        {
          id: `mov_${Date.now()}`,
          shopId: prev.shop.id,
          variantId,
          delta,
          reason: 'manual_adjust',
          referenceId: 'manual',
          actor: prev.currentRole,
          createdAt: now,
        },
        ...prev.stockMovements,
      ],
    }));
    setLastNotice(`Updated ${v.sku} on-hand stock to ${nextOnHand}.`);
  };

  const addPaymentEntry = (
    provider: 'bKash' | 'Nagad' | 'Rocket',
    txId: string,
    amountMinor: number,
    senderMasked: string
  ) => {
    const now = new Date().toISOString();
    const entry: PaymentLedgerEntry = {
      id: `pay_${Date.now()}`,
      shopId: state.shop.id,
      provider,
      txId: txId.trim().toUpperCase(),
      amountMinor,
      senderMasked,
      receivedAt: now,
      status: 'Unclaimed',
    };
    setState((prev) => ({
      ...prev,
      payments: [entry, ...prev.payments],
    }));
    setLastNotice(`Added ${provider} ledger entry ${entry.txId}.`);
  };

  const simulateIncomingEvent: StoreContextValue['simulateIncomingEvent'] = ({
    kind,
    eventId,
    channel = 'WhatsApp',
    sender = 'Simulated Buyer',
    text = '',
    txId,
    amountMinor,
  }) => {
    if (state.processedEventIds.includes(eventId)) {
      setState((prev) => ({
        ...prev,
        automationRuns: [
          {
            id: `arun_${Date.now()}`,
            shopId: prev.shop.id,
            ruleId: 'auto_01',
            ruleName: 'Idempotency Guard',
            idempotencyKey: eventId,
            status: 'Deduplicated',
            summary: `Duplicate event "${eventId}" ignored safely.`,
            createdAt: new Date().toISOString(),
          },
          ...prev.automationRuns,
        ],
      }));
      setLastNotice(`Event ${eventId} already processed — deduplicated safely.`);
      return;
    }

    const now = new Date().toISOString();

    if (kind === 'ai_outage') {
      setState((prev) => ({
        ...prev,
        processedEventIds: [...prev.processedEventIds, eventId],
        shop: { ...prev.shop, aiEnabled: false },
        incidents: [
          {
            id: `inc_${Date.now()}`,
            shopId: prev.shop.id,
            severity: 'Medium',
            title: 'Simulated AI provider outage',
            details: 'AI adapter disabled; all workflows switched cleanly to Rules fallback.',
            status: 'Mitigated',
            reportedBy: 'Event Simulator',
            createdAt: now,
          },
          ...prev.incidents,
        ],
      }));
      setLastNotice('AI outage simulated: switched cleanly to deterministic Rules fallback.');
      return;
    }

    if (kind === 'payment') {
      addPaymentEntry('bKash', txId || `TXN-SIM-${Date.now().toString().slice(-5)}`, amountMinor || 152000, '01700-***888');
      setState((prev) => ({ ...prev, processedEventIds: [...prev.processedEventIds, eventId] }));
      return;
    }

    if (kind === 'delay') {
      setState((prev) => ({
        ...prev,
        processedEventIds: [...prev.processedEventIds, eventId],
        shipments: prev.shipments.map((s, idx) =>
          idx === 0
            ? {
                ...s,
                status: 'Delayed',
                delayAlerted: true,
                lastUpdate: 'Simulated courier delay in regional sorting hub',
              }
            : s
        ),
      }));
      setLastNotice('Simulated parcel delay alert triggered.');
      return;
    }

    if (kind === 'live_comment') {
      addLiveComment(sender, text || 'A12 red 2 nibo');
      setState((prev) => ({ ...prev, processedEventIds: [...prev.processedEventIds, eventId] }));
      return;
    }

    const newMsg: InboxMessage = {
      id: `msg_${Date.now()}`,
      shopId: state.shop.id,
      eventId,
      channel,
      senderHandle: sender,
      rawText: text || 'Assalamu Alaikum, A14 Terracotta M 1 ta nibo, Dhanmondi 27 Dhaka 01700-000188',
      receivedAt: now,
      status: 'Unread',
    };
    newMsg.extraction = evaluateRulesFallbackIntake(
      newMsg,
      state.shop,
      state.products,
      state.variants,
      state.knowledgeEntries
    );
    if (newMsg.extraction.injectionDetected) {
      newMsg.status = 'Flagged';
    }
    setState((prev) => ({
      ...prev,
      processedEventIds: [...prev.processedEventIds, eventId],
      messages: [newMsg, ...prev.messages],
    }));
    setLastNotice(`Simulated ${channel} message ingested and parsed.`);
  };

  const addLiveComment = (buyerHandle: string, rawComment: string) => {
    const parsed = parseLiveCommentDeterministic(rawComment, state.products, state.variants);
    const now = new Date().toISOString();
    const variant = parsed.variantId
      ? state.variants.find((v) => v.id === parsed.variantId)
      : undefined;
    const available = variant ? variant.onHand - variant.reserved : 0;

    const claim: LiveClaim = {
      id: `live_${Date.now()}`,
      shopId: state.shop.id,
      buyerHandle,
      rawComment,
      productCode: parsed.productCode ?? 'UNKNOWN',
      variantLabel: parsed.variantLabel ?? 'Unknown',
      quantity: parsed.quantity,
      queuePosition: state.liveClaims.length + 1,
      status: available >= parsed.quantity ? 'Queued' : 'Waitlisted (Out of Stock)',
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      liveClaims: [...prev.liveClaims, claim],
    }));
    setLastNotice(
      claim.status === 'Queued'
        ? `Live claim #${claim.queuePosition} queued for ${claim.productCode}.`
        : `Stock at 0 or insufficient — ${buyerHandle} placed on waitlist.`
    );
  };

  const convertLiveClaimToOrder = (claimId: string) => {
    if (!guardRole('approve_order')) return;
    const claim = state.liveClaims.find((c) => c.id === claimId);
    if (!claim) return;
    const product = state.products.find((p) => p.code === claim.productCode);
    const variant = state.variants.find(
      (v) => v.productId === product?.id && v.label === claim.variantLabel
    );
    if (!product || !variant) {
      setLastError('Matching product/variant not found for live claim.');
      return;
    }

    const now = new Date().toISOString();
    const orderId = `ord_live_${Date.now()}`;
    const orderNum = `GS-${1021 + state.orders.length}`;
    const newOrder: Order = {
      id: orderId,
      shopId: state.shop.id,
      orderNumber: orderNum,
      customerId: 'cust_05',
      customerName: claim.buyerHandle,
      customerPhoneMasked: '01700-***000',
      deliveryAddress: 'Awaiting live buyer address confirmation',
      district: 'Dhaka',
      area: 'Dhaka',
      channel: 'Facebook Live',
      status: 'Draft',
      items: [
        {
          id: `oit_${Date.now()}`,
          orderId,
          productId: product.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: variant.label,
          quantity: claim.quantity,
          unitPriceMinor: variant.priceMinor,
        },
      ],
      subtotalMinor: variant.priceMinor * claim.quantity,
      deliveryChargeMinor: state.shop.dhakaDeliveryMinor,
      totalMinor: variant.priceMinor * claim.quantity + state.shop.dhakaDeliveryMinor,
      paidMinor: 0,
      paymentMethod: 'COD',
      riskAssessment: assessDeliveryRisk(
        undefined,
        '',
        '',
        variant.priceMinor * claim.quantity,
        'COD',
        0
      ),
      approvedBy: state.currentRole,
      createdAt: now,
      updatedAt: now,
    };

    const res = reserveStockAtomic(
      { ...state, orders: [newOrder, ...state.orders] },
      orderId,
      variant.id,
      claim.quantity,
      state.currentRole,
      now
    );

    if (!res.ok) {
      setState((prev) => ({
        ...res.nextState,
        orders: prev.orders,
        liveClaims: prev.liveClaims.map((c) =>
          c.id === claimId ? { ...c, status: 'Waitlisted (Out of Stock)' } : c
        ),
      }));
      setLastError(res.error ?? 'Out of stock; claim waitlisted.');
      return;
    }

    const trans = transitionOrderState(
      res.nextState,
      orderId,
      'Reserved',
      state.currentRole,
      'Converted from FCFS live claim'
    );

    setState({
      ...trans.nextState,
      liveClaims: trans.nextState.liveClaims.map((c) =>
        c.id === claimId ? { ...c, status: 'Converted', orderId } : c
      ),
    });
    setLastNotice(`Converted live claim into ${orderNum} and reserved ${claim.quantity} unit(s).`);
  };

  const createSocialPost = async (
    productId: string,
    variantId: string
  ): Promise<SocialPost | null> => {
    const product = state.products.find((p) => p.id === productId);
    const variant = state.variants.find((v) => v.id === variantId);
    if (!product || !variant) return null;

    const available = Math.max(0, variant.onHand - variant.reserved);
    const priceBdt = Math.round(variant.priceMinor / 100);
    let captionEn = `${product.name} (${variant.label}) — ৳${priceBdt}. ${available} in stock. Code: ${product.code}.`;
    let captionBn = `${product.nameBn} (${variant.label}) — ৳${priceBdt}। ${available}টি স্টকে আছে। অর্ডার কোড: ${product.code}।`;
    let captionBilingual = `${product.name} | ${product.nameBn} — ৳${priceBdt} (${available} available).`;
    let mode: 'AI' | 'Rules fallback' = 'Rules fallback';

    if (state.shop.aiEnabled) {
      try {
        const res = await fetch('/api/ai/content', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product,
            variant,
            shop: state.shop,
            knowledgeEntries: state.knowledgeEntries,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          captionEn = data.captionEn ?? captionEn;
          captionBn = data.captionBn ?? captionBn;
          captionBilingual = data.captionBilingual ?? captionBilingual;
          mode = data.mode ?? 'Rules fallback';
        }
      } catch {
        // fallback already set
      }
    }

    const post: SocialPost = {
      id: `post_${Date.now()}`,
      shopId: state.shop.id,
      productId,
      captionEn,
      captionBn,
      captionBilingual,
      priceVerifiedMinor: variant.priceMinor,
      stockSnapshot: available,
      status: 'Draft',
      mode,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      posts: [post, ...prev.posts],
    }));
    setLastNotice(`Drafted post grounded in verified price ৳${priceBdt} & stock ${available} (${mode}).`);
    return post;
  };

  const approveSocialPost = (postId: string) => {
    if (!guardRole('send_message')) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, status: 'Approved' } : p)),
    }));
    setLastNotice('Post approved for publishing.');
  };

  const createResellerOrder: StoreContextValue['createResellerOrder'] = ({
    resellerId,
    customerName,
    phone,
    address,
    district,
    productId,
    variantId,
    quantity,
  }) => {
    if (state.currentRole === 'auditor') {
      setLastError('Auditor mode is read-only.');
      return;
    }
    const reseller = state.resellers.find((r) => r.id === resellerId);
    const product = state.products.find((p) => p.id === productId);
    const variant = state.variants.find((v) => v.id === variantId);
    if (!reseller || !product || !variant) return;

    const now = new Date().toISOString();
    const orderId = `ord_res_${Date.now()}`;
    const orderNum = `GS-${1021 + state.orders.length}`;
    const subtotal = variant.priceMinor * quantity;
    const delivery =
      district === 'Dhaka' ? state.shop.dhakaDeliveryMinor : state.shop.outsideDhakaDeliveryMinor;
    const total = subtotal + delivery;

    const newOrder: Order = {
      id: orderId,
      shopId: state.shop.id,
      orderNumber: orderNum,
      customerId: 'cust_01',
      customerName,
      customerPhoneMasked: maskPhone(phone),
      deliveryAddress: address,
      district,
      area: district,
      channel: 'Messenger',
      resellerId,
      status: 'Draft',
      items: [
        {
          id: `oit_${Date.now()}`,
          orderId,
          productId,
          variantId,
          productName: product.name,
          variantLabel: variant.label,
          quantity,
          unitPriceMinor: variant.priceMinor,
        },
      ],
      subtotalMinor: subtotal,
      deliveryChargeMinor: delivery,
      totalMinor: total,
      paidMinor: 0,
      paymentMethod: 'COD',
      riskAssessment: assessDeliveryRisk(undefined, address, phone, total, 'COD', 0),
      createdAt: now,
      updatedAt: now,
    };

    const resAttempt = reserveStockAtomic(
      { ...state, orders: [newOrder, ...state.orders] },
      orderId,
      variantId,
      quantity,
      reseller.name,
      now
    );
    if (!resAttempt.ok) {
      setLastError(resAttempt.error ?? 'Insufficient stock.');
      return;
    }

    const commission: Commission = {
      id: `com_${Date.now()}`,
      shopId: state.shop.id,
      resellerId,
      resellerName: reseller.name,
      orderId,
      orderNumber: orderNum,
      orderTotalMinor: total,
      amountMinor: calculateCommission(subtotal, reseller.commissionRateBps),
      status: 'Pending',
      createdAt: now,
    };

    const trans = transitionOrderState(
      resAttempt.nextState,
      orderId,
      'Reserved',
      reseller.name,
      'Reseller order submitted'
    );

    setState({
      ...trans.nextState,
      commissions: [commission, ...trans.nextState.commissions],
    });
    setLastNotice(`Reseller order ${orderNum} created with pending commission.`);
  };

  const markCommissionPaid = (commissionId: string) => {
    if (!guardRole('approve_order')) return;
    setState((prev) => ({
      ...prev,
      commissions: prev.commissions.map((c) =>
        c.id === commissionId ? { ...c, status: 'Paid' } : c
      ),
    }));
    setLastNotice('Reseller commission marked as Paid.');
  };

  const toggleAutomation = (ruleId: string) => {
    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const runAutomationIdempotent = (ruleId: string, idempotencyKey?: string) => {
    const rule = state.automations.find((r) => r.id === ruleId);
    if (!rule) return;
    const key = idempotencyKey || `idem_${ruleId}_${new Date().toISOString().slice(0, 13)}`;
    const alreadyRan = state.automationRuns.some((ar) => ar.idempotencyKey === key);
    const now = new Date().toISOString();

    if (alreadyRan) {
      setState((prev) => ({
        ...prev,
        automationRuns: [
          {
            id: `arun_${Date.now()}`,
            shopId: prev.shop.id,
            ruleId: rule.id,
            ruleName: rule.name,
            idempotencyKey: key,
            status: 'Deduplicated',
            summary: `Idempotency key "${key}" already executed — skipped without duplicating records.`,
            createdAt: now,
          },
          ...prev.automationRuns,
        ],
      }));
      setLastNotice(`Deduplicated: "${rule.name}" already ran for key ${key}.`);
      return;
    }

    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((r) =>
        r.id === ruleId ? { ...r, runsCount: r.runsCount + 1, lastRunAt: now } : r
      ),
      automationRuns: [
        {
          id: `arun_${Date.now()}`,
          shopId: prev.shop.id,
          ruleId: rule.id,
          ruleName: rule.name,
          idempotencyKey: key,
          status:
            rule.approvalRule === 'Human Approval Required'
              ? 'Awaiting Approval'
              : 'Succeeded',
          summary: `Executed "${rule.name}" (${rule.action}).`,
          createdAt: now,
        },
        ...prev.automationRuns,
      ],
    }));
    setLastNotice(`Automation "${rule.name}" executed.`);
  };

  const updateAutonomy = (key: keyof Shop['autonomy'], level: AutonomyLevel) => {
    setState((prev) => ({
      ...prev,
      shop: {
        ...prev.shop,
        autonomy: { ...prev.shop.autonomy, [key]: level },
      },
    }));
    setLastNotice(`Updated autonomy policy for ${key}.`);
  };

  const approveKnowledgeEntry = (kbId: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeEntries: prev.knowledgeEntries.map((k) =>
        k.id === kbId ? { ...k, status: 'Approved', version: k.version + 1 } : k
      ),
    }));
    setLastNotice('Knowledge entry approved and version bumped.');
  };

  const updateShopSettings = (patch: Partial<Shop>) => {
    setState((prev) => ({
      ...prev,
      shop: { ...prev.shop, ...patch },
    }));
    setLastNotice('Shop settings saved.');
  };

  const deleteCustomerPersonalData = (customerId: string) => {
    if (!guardRole('approve_order')) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              name: '[Deleted Customer]',
              phone: '00000-000000',
              phoneMasked: '[Deleted]',
              address: '[Deleted upon request]',
              consentMarketing: false,
              consentDataStorage: false,
            }
          : c
      ),
      memoryItems: prev.memoryItems.filter((m) => m.customerId !== customerId),
      auditEvents: [
        {
          id: `aud_${Date.now()}`,
          shopId: prev.shop.id,
          actor: prev.currentRole,
          agent: 'Privacy Governance',
          action: 'erase_customer_pii',
          recordType: 'customer',
          recordId: customerId,
          beforeSummary: 'Customer PII & memory stored',
          afterSummary: 'Personal data erased; financial order totals retained anonymized',
          engineVersion: ENGINE_VERSION,
          result: 'Success',
          createdAt: now,
        },
        ...prev.auditEvents,
      ],
    }));
    setLastNotice('Customer personal data erased and logged.');
  };

  const toggleCustomerConsent = (customerId: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, consentMarketing: !c.consentMarketing } : c
      ),
    }));
  };

  const resolveIncident = (incidentId: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((i) =>
        i.id === incidentId ? { ...i, status: 'Resolved' } : i
      ),
    }));
    setLastNotice('Incident marked Resolved.');
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        lastError,
        lastNotice,
        clearFeedback,
        setLanguage,
        setRole,
        toggleAiEnabled,
        resetDemo,
        extractMessage,
        approveMessageToOrder,
        sendApprovedReply,
        rejectExtraction,
        saveLearningAlias,
        removeMemoryItem,
        reportMistake,
        reconcileOrder,
        approveOrderPayment,
        transitionOrder,
        bookShipment,
        markShipmentStatus,
        releaseExpiredHoldsNow,
        adjustVariantStock,
        addPaymentEntry,
        simulateIncomingEvent,
        addLiveComment,
        convertLiveClaimToOrder,
        createSocialPost,
        approveSocialPost,
        createResellerOrder,
        markCommissionPaid,
        toggleAutomation,
        runAutomationIdempotent,
        updateAutonomy,
        approveKnowledgeEntry,
        updateShopSettings,
        deleteCustomerPersonalData,
        toggleCustomerConsent,
        resolveIncident,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
