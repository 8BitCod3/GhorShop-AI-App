import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Minus, Plus, RefreshCw, Shield, Truck } from 'lucide-react';
import { ALLOWED_TRANSITIONS } from '../../domain/engine';
import { formatBDT, STATUS_LABELS, UI_COPY } from '../../domain/i18n';
import { OrderStatus } from '../../domain/types';
import { useStore } from '../../state/StoreContext';

const ALL_STATUSES: Array<'All' | OrderStatus> = [
  'All',
  'Draft',
  'Awaiting info',
  'Reserved',
  'Payment review',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Returned',
  'Cancelled',
];

export const OrdersView: React.FC = () => {
  const {
    state,
    reconcileOrder,
    approveOrderPayment,
    transitionOrder,
    bookShipment,
  } = useStore();
  const copy = UI_COPY[state.language];

  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(state.orders[0]?.id ?? '');
  const [txInput, setTxInput] = useState('');

  const filtered = useMemo(() => {
    return state.orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (
        search.trim() &&
        !o.orderNumber.toLowerCase().includes(search.toLowerCase()) &&
        !o.customerName.toLowerCase().includes(search.toLowerCase()) &&
        !(o.claimedTxId ?? '').toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.orders, statusFilter, search]);

  const selected =
    state.orders.find((o) => o.id === selectedOrderId) ?? filtered[0] ?? null;

  const selectedEvents = useMemo(
    () => state.orderEvents.filter((e) => e.orderId === selected?.id),
    [state.orderEvents, selected]
  );

  const selectedShipment = useMemo(
    () => state.shipments.find((s) => s.orderId === selected?.id),
    [state.shipments, selected]
  );

  const validNextStates = selected ? ALLOWED_TRANSITIONS[selected.status] : [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {copy.ordersTitle}
        </h1>
        <p className="text-xs text-slate-500">
          10-state order workflow · Atomic stock &amp; deterministic payment verification
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={copy.searchPlaceholder}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-72"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All statuses' : STATUS_LABELS[s][state.language]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Orders List */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">{copy.emptyState}</div>
          ) : (
            <ul className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
              {filtered.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrderId(o.id);
                      setTxInput(o.claimedTxId ?? '');
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                      selected?.id === o.id ? 'bg-emerald-50/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900">
                        {o.orderNumber}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {STATUS_LABELS[o.status][state.language]}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-900 truncate">
                        {o.customerName}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatBDT(o.totalMinor)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {o.channel} · {o.district} · Risk: {o.riskAssessment.level}
                      {o.reconciliationStatus ? ` · Pay: ${o.reconciliationStatus}` : ''}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Order Detail */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
          {!selected ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Select an order to inspect details.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {selected.orderNumber} · {selected.channel} · Status:{' '}
                    <strong className="text-slate-900">
                      {STATUS_LABELS[selected.status][state.language]}
                    </strong>
                  </div>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                    {selected.customerName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {selected.customerPhoneMasked} · {selected.deliveryAddress}
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {formatBDT(selected.totalMinor)}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Paid: {formatBDT(selected.paidMinor)} ({selected.paymentMethod})
                  </div>
                </div>
              </div>

              {/* Items */}
              <div>
                <h3 className="text-xs font-semibold text-slate-600">Order Items</h3>
                <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selected.items.map((it) => (
                    <li
                      key={it.id}
                      className="flex items-center justify-between px-3 py-2 text-sm"
                    >
                      <span>
                        {it.productName} ({it.variantLabel}) × {it.quantity}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatBDT(it.unitPriceMinor * it.quantity)}
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span>Delivery charge ({selected.district})</span>
                    <span className="font-mono tabular-nums">
                      {formatBDT(selected.deliveryChargeMinor)}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Payment Reconciliation Panel */}
              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-800">
                    Payment Reconciliation (Deterministic Ledger Match)
                  </h3>
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {selected.reconciliationStatus ?? 'Unreconciled'}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    value={txInput || selected.claimedTxId || ''}
                    onChange={(e) => setTxInput(e.target.value)}
                    placeholder="Enter TxID (e.g. TXN-BK-99201)"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      reconcileOrder(selected.id, txInput || selected.claimedTxId)
                    }
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Run Match Check
                  </button>
                  <button
                    type="button"
                    disabled={
                      selected.status === 'Confirmed' ||
                      selected.status === 'Packed' ||
                      selected.status === 'Shipped' ||
                      selected.status === 'Delivered'
                    }
                    onClick={() => approveOrderPayment(selected.id)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Payment
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Policy: Screenshots or customer claims never auto-confirm payment.
                </p>
              </div>

              {/* Delivery Risk Panel */}
              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <Shield className="h-4 w-4 text-slate-600" />
                    Delivery Risk Assessment
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      selected.riskAssessment.level === 'High'
                        ? 'text-red-700'
                        : selected.riskAssessment.level === 'Medium'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {selected.riskAssessment.level} risk (score {selected.riskAssessment.score})
                  </span>
                </div>
                <ul className="mt-2 list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                  {selected.riskAssessment.factors.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="mt-2 text-xs font-medium text-slate-800">
                  Suggested action:{' '}
                  {state.language === 'bn'
                    ? selected.riskAssessment.suggestedActionBn
                    : selected.riskAssessment.suggestedActionEn}
                </p>
              </div>

              {/* Courier Booking & State Transitions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {!selectedShipment ? (
                    (['Steadfast', 'Pathao', 'RedX'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => bookShipment(selected.id, c)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Book {c}
                      </button>
                    ))
                  ) : (
                    <span className="text-xs text-slate-700">
                      Courier: <strong>{selectedShipment.courier}</strong> ·{' '}
                      <span className="font-mono">{selectedShipment.trackingCode}</span> (
                      {selectedShipment.status})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {validNextStates.map((nextSt) => (
                    <button
                      key={nextSt}
                      type="button"
                      onClick={() =>
                        transitionOrder(selected.id, nextSt, 'Seller transition')
                      }
                      className="min-h-[38px] rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Move to {STATUS_LABELS[nextSt][state.language]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Order Events Timeline */}
              <div>
                <h3 className="text-xs font-semibold text-slate-600">
                  Audit &amp; Transition History
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {selectedEvents.map((ev) => (
                    <li key={ev.id} className="flex items-center justify-between gap-2">
                      <span>
                        {ev.fromStatus ?? 'New'} &rarr; <strong>{ev.toStatus}</strong> ({ev.reason})
                      </span>
                      <span className="font-mono text-slate-500">
                        {ev.actor}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const StockView: React.FC = () => {
  const { state, adjustVariantStock, releaseExpiredHoldsNow } = useStore();
  const copy = UI_COPY[state.language];
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    return state.variants
      .map((v) => {
        const prod = state.products.find((p) => p.id === v.productId);
        return { variant: v, product: prod };
      })
      .filter(({ variant, product }) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          variant.sku.toLowerCase().includes(q) ||
          variant.label.toLowerCase().includes(q) ||
          (product?.name ?? '').toLowerCase().includes(q) ||
          (product?.code ?? '').toLowerCase().includes(q)
        );
      });
  }, [state.variants, state.products, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {copy.stockTitle}
          </h1>
          <p className="text-xs text-slate-500">
            12 products · Atomic reservation rules · Available stock never goes negative
          </p>
        </div>

        <button
          type="button"
          onClick={() => releaseExpiredHoldsNow()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Release Expired Holds
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter by product code (e.g. A12), SKU or name..."
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-80"
      />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">Code / SKU</th>
              <th className="px-4 py-3">Product &amp; Variant</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">{copy.onHandStock}</th>
              <th className="px-4 py-3 text-right">{copy.reservedStock}</th>
              <th className="px-4 py-3 text-right">{copy.availableStock}</th>
              <th className="px-4 py-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ variant, product }) => {
              const avail = Math.max(0, variant.onHand - variant.reserved);
              const low = avail <= variant.lowStockThreshold;
              return (
                <tr key={variant.id} className={low ? 'bg-amber-50/40' : ''}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    {variant.sku}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {product?.name} · {variant.label}
                    </div>
                    {low && (
                      <div className="text-xs font-semibold text-amber-700">
                        Low stock alert (threshold {variant.lowStockThreshold})
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatBDT(variant.priceMinor)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {variant.onHand}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                    {variant.reserved}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-800">
                    {avail}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustVariantStock(variant.id, -1)}
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded border border-slate-300 bg-white hover:bg-slate-50"
                        aria-label={`Decrease stock for ${variant.sku}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustVariantStock(variant.id, 1)}
                        className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded border border-slate-300 bg-white hover:bg-slate-50"
                        aria-label={`Increase stock for ${variant.sku}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Active Reservations */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Stock Reservations &amp; Expiry Timers
        </h2>
        <ul className="mt-3 divide-y divide-slate-100 text-xs">
          {state.reservations.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span>
                Order <strong>{r.orderId}</strong> · Variant {r.variantId} · Qty {r.quantity}
              </span>
              <span className="font-mono text-slate-600">
                {r.status} · Expires {r.expiresAt.slice(11, 16)} BST
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const PaymentsView: React.FC = () => {
  const { state, addPaymentEntry, reconcileOrder, approveOrderPayment } = useStore();
  const copy = UI_COPY[state.language];
  const [provider, setProvider] = useState<'bKash' | 'Nagad' | 'Rocket'>('bKash');
  const [txId, setTxId] = useState('');
  const [amountBdt, setAmountBdt] = useState('1520');
  const [sender, setSender] = useState('01700-***103');

  const reviewOrders = state.orders.filter(
    (o) => o.status === 'Payment review' || o.reconciliationStatus === 'Partial' || o.reconciliationStatus === 'Duplicate'
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {copy.paymentsTitle}
        </h1>
        <p className="text-xs text-slate-500">
          Simulated bKash / Nagad / Rocket ledger · Deterministic matching (screenshots never mark paid)
        </p>
      </div>

      {/* Orders needing payment verification */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Orders Flagged for Payment Verification
        </h2>
        {reviewOrders.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">All claimed payments verified.</p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {reviewOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                    <span>·</span>
                    <span className="font-semibold text-amber-700">
                      {o.reconciliationStatus ?? 'Needs review'}
                    </span>
                    <span>·</span>
                    <span className="font-mono">{o.claimedTxId ?? 'No TxID'}</span>
                  </div>
                  <div className="mt-1 text-sm text-slate-800">
                    {o.customerName} — Total {formatBDT(o.totalMinor)} (Paid {formatBDT(o.paidMinor)})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reconcileOrder(o.id)}
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Re-check Ledger
                  </button>
                  <button
                    type="button"
                    onClick={() => approveOrderPayment(o.id)}
                    className="min-h-[38px] rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    Confirm if Matched
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Simulated Settlement Entry */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!txId.trim()) return;
          addPaymentEntry(
            provider,
            txId,
            Math.max(0, parseInt(amountBdt || '0', 10)) * 100,
            sender
          );
          setTxId('');
        }}
        className="rounded-xl border border-slate-200 bg-white p-4"
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Add Simulated Mobile Wallet Settlement
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as 'bKash' | 'Nagad' | 'Rocket')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Rocket">Rocket</option>
          </select>
          <input
            value={txId}
            onChange={(e) => setTxId(e.target.value)}
            placeholder="TxID (e.g. NG-77881)"
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
          <input
            type="number"
            value={amountBdt}
            onChange={(e) => setAmountBdt(e.target.value)}
            placeholder="Amount BDT"
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Record Ledger Entry
          </button>
        </div>
      </form>

      {/* Settlement Ledger Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">TxID</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Sender (Masked)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Linked Order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{p.provider}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                  {p.txId}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatBDT(p.amountMinor)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {p.senderMasked}
                </td>
                <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                  {p.status}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {p.claimedByOrderId ?? 'Unclaimed'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reconciliation Log */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Reconciliation Decisions
        </h2>
        <ul className="mt-3 divide-y divide-slate-100 text-xs">
          {state.reconciliations.map((rec) => (
            <li key={rec.id} className="py-2.5 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900">{rec.result}</span> · Order{' '}
                <span className="font-mono">{rec.orderId}</span> · {rec.explanation}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
