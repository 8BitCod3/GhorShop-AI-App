import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Edit3, RefreshCw, Send, ShieldAlert, XCircle } from 'lucide-react';
import { formatBDT, STATUS_LABELS, UI_COPY } from '../../domain/i18n';
import { useStore } from '../../state/StoreContext';
import { ChannelType } from '../../domain/types';

export const TodayView: React.FC<{
  onNavigateTab: (tab: 'inbox' | 'orders' | 'stock' | 'payments' | 'more') => void;
}> = ({ onNavigateTab }) => {
  const { state, releaseExpiredHoldsNow } = useStore();
  const copy = UI_COPY[state.language];

  const unreadMessages = state.messages.filter((m) => m.status === 'Unread' || m.status === 'Flagged');
  const paymentReviews = state.orders.filter((o) => o.status === 'Payment review');
  const awaitingInfo = state.orders.filter((o) => o.status === 'Awaiting info');
  const delayedShipments = state.shipments.filter((s) => s.status === 'Delayed');
  const lowStockVariants = state.variants.filter(
    (v) => v.onHand - v.reserved <= v.lowStockThreshold
  );
  const confirmedTotalMinor = state.orders
    .filter((o) => ['Confirmed', 'Packed', 'Shipped', 'Delivered'].includes(o.status))
    .reduce((acc, o) => acc + o.totalMinor, 0);
  const collectedMinor = state.orders.reduce((acc, o) => acc + o.paidMinor, 0);

  const urgentQueue = useMemo(() => {
    const items: Array<{
      id: string;
      urgency: 'High' | 'Medium';
      title: string;
      detail: string;
      actionLabel: string;
      tab: 'inbox' | 'orders' | 'stock' | 'payments' | 'more';
    }> = [];

    const injMsg = state.messages.find((m) => m.extraction?.injectionDetected);
    if (injMsg) {
      items.push({
        id: 'u_inj',
        urgency: 'High',
        title: `Prompt injection flagged in ${injMsg.id}`,
        detail: `${injMsg.senderHandle} attempted instruction override. Locked by Trust Agent.`,
        actionLabel: 'Inspect in Inbox',
        tab: 'inbox',
      });
    }
    for (const o of paymentReviews.slice(0, 3)) {
      items.push({
        id: `u_pay_${o.id}`,
        urgency: 'High',
        title: `Payment review needed: ${o.orderNumber}`,
        detail: `${o.customerName} · ${o.reconciliationStatus ?? 'Needs review'} (${o.claimedTxId ?? 'No TxID'})`,
        actionLabel: 'Verify Payment',
        tab: 'payments',
      });
    }
    for (const s of delayedShipments) {
      items.push({
        id: `u_del_${s.id}`,
        urgency: 'High',
        title: `Delayed parcel: ${s.orderNumber} (${s.courier})`,
        detail: s.lastUpdate,
        actionLabel: 'Open Shipping',
        tab: 'more',
      });
    }
    for (const o of awaitingInfo.slice(0, 2)) {
      items.push({
        id: `u_info_${o.id}`,
        urgency: 'Medium',
        title: `Missing delivery details: ${o.orderNumber}`,
        detail: `${o.customerName} · ${o.deliveryAddress}`,
        actionLabel: 'Review Order',
        tab: 'orders',
      });
    }
    for (const v of lowStockVariants.slice(0, 2)) {
      items.push({
        id: `u_stk_${v.id}`,
        urgency: 'Medium',
        title: `Low stock alert: ${v.sku} (${v.label})`,
        detail: `Available: ${Math.max(0, v.onHand - v.reserved)} unit(s) left`,
        actionLabel: 'Manage Stock',
        tab: 'stock',
      });
    }
    return items;
  }, [state.messages, paymentReviews, delayedShipments, awaitingInfo, lowStockVariants]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {copy.todayTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{copy.todaySubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => releaseExpiredHoldsNow()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Release Expired Holds
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Unread / Flagged Inbox</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {unreadMessages.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across 3 channels</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Confirmed Sales</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatBDT(confirmedTotalMinor)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Collected: {formatBDT(collectedMinor)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Payment Reviews</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {paymentReviews.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Manual approval required</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Low Stock SKUs</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {lowStockVariants.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Zero negative stock rule</div>
        </div>
      </div>

      {/* Ranked Urgent Queue */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3.5 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {copy.urgentActions}
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {urgentQueue.length} items
          </span>
        </div>

        {urgentQueue.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{copy.emptyState}</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {urgentQueue.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        item.urgency === 'High' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {item.urgency} urgency
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-900">{item.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {item.actionLabel}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Daily Close Snapshot */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Daily Close Summary (Computed from Stored Records)
        </h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <span className="text-slate-500">Total orders tracked:</span>{' '}
            <span className="font-mono font-semibold tabular-nums">{state.orders.length}</span>
          </div>
          <div>
            <span className="text-slate-500">Delivered orders:</span>{' '}
            <span className="font-mono font-semibold tabular-nums">
              {state.orders.filter((o) => o.status === 'Delivered').length}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Open incidents:</span>{' '}
            <span className="font-mono font-semibold tabular-nums">
              {state.incidents.filter((i) => i.status !== 'Resolved').length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const InboxView: React.FC<{
  onOpenOrderTab: () => void;
}> = ({ onOpenOrderTab }) => {
  const {
    state,
    extractMessage,
    approveMessageToOrder,
    sendApprovedReply,
    rejectExtraction,
    saveLearningAlias,
    reportMistake,
  } = useStore();
  const copy = UI_COPY[state.language];

  const [channelFilter, setChannelFilter] = useState<'All' | ChannelType>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(state.messages[0]?.id ?? '');
  const [editingMode, setEditingMode] = useState(false);
  const [editAddress, setEditAddress] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editQty, setEditQty] = useState('1');
  const [replyLang, setReplyLang] = useState<'en' | 'bn'>(state.language);
  const [replyDraft, setReplyDraft] = useState('');
  const [loadingExtract, setLoadingExtract] = useState(false);

  const filteredMessages = useMemo(() => {
    return state.messages.filter((m) => {
      if (channelFilter !== 'All' && m.channel !== channelFilter) return false;
      if (
        search.trim() &&
        !m.senderHandle.toLowerCase().includes(search.toLowerCase()) &&
        !m.rawText.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.messages, channelFilter, search]);

  const selected =
    state.messages.find((m) => m.id === selectedId) ?? filteredMessages[0] ?? null;

  const selectMessage = (id: string) => {
    setSelectedId(id);
    setEditingMode(false);
    const m = state.messages.find((x) => x.id === id);
    if (m?.extraction) {
      setEditAddress(m.extraction.address.value ?? '');
      setEditPhone(m.extraction.phone.value ?? '');
      setEditCode(m.extraction.productCode.value ?? '');
      setEditQty(String(m.extraction.quantity.value ?? 1));
      setReplyDraft(
        replyLang === 'bn' ? m.extraction.draftReplyBn : m.extraction.draftReplyEn
      );
    }
  };

  const handleRunExtraction = async () => {
    if (!selected) return;
    setLoadingExtract(true);
    await extractMessage(selected.id);
    setLoadingExtract(false);
  };

  const ext = selected?.extraction;
  const activeReplyText =
    replyDraft ||
    (ext ? (replyLang === 'bn' ? ext.draftReplyBn : ext.draftReplyEn) : '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {copy.inboxTitle}
          </h1>
          <p className="text-xs text-slate-500">
            Simulated Messenger, WhatsApp &amp; Live feeds · Untrusted input isolated by Trust Agent
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['All', 'Messenger', 'WhatsApp', 'Facebook Live'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                channelFilter === ch
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left List */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
          <div className="border-b border-slate-200 p-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {filteredMessages.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">{copy.emptyState}</div>
          ) : (
            <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
              {filteredMessages.map((m) => {
                const isSelected = selected?.id === m.id;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => selectMessage(m.id)}
                      className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                        isSelected ? 'bg-emerald-50/70' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">
                          {m.senderHandle}
                        </span>
                        <span>
                          {m.channel} · {m.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-700">
                        {m.rawText}
                      </p>
                      {m.extraction?.injectionDetected && (
                        <div className="mt-1 text-xs font-semibold text-red-700">
                          Prompt injection flagged
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Detail & AI Proposal */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
          {!selected ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Select a message to inspect AI extraction.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {selected.id} · {selected.channel} (Simulated) · Language:{' '}
                    {ext?.detectedLanguage ?? 'Unknown'}
                  </div>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                    {selected.senderHandle}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={loadingExtract}
                    onClick={handleRunExtraction}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingExtract ? 'animate-spin' : ''}`} />
                    {loadingExtract ? 'Analyzing...' : 'Re-run Intake'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reportMistake(
                        'Order Intake Agent',
                        `Seller flagged extraction on ${selected.id}`
                      )
                    }
                    className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    {copy.reportMistake}
                  </button>
                </div>
              </div>

              {/* Raw Untrusted Message */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs font-medium text-slate-500">
                  Untrusted Customer Text (read-only data)
                </div>
                <p className="mt-1 text-sm text-slate-900">{selected.rawText}</p>
              </div>

              {ext?.injectionDetected && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
                  <div>
                    <div className="font-semibold">Trust Agent Warning</div>
                    <p className="mt-0.5">{ext.injectionReason}</p>
                  </div>
                </div>
              )}

              {ext && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Engine:{' '}
                      <strong className="text-slate-900">{ext.mode}</strong> · KB Sources:{' '}
                      {ext.sourcesUsed.join(', ')}
                    </span>
                    {ext.missingFields.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Missing: {ext.missingFields.join(', ')}
                      </span>
                    )}
                  </div>

                  {/* Extracted Fields Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2">Field</th>
                          <th className="px-3 py-2">Extracted Value</th>
                          <th className="px-3 py-2">Confidence</th>
                          <th className="px-3 py-2">Evidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[
                          { label: 'Product Code', f: ext.productCode },
                          { label: 'Variant', f: ext.variantLabel },
                          { label: 'Quantity', f: ext.quantity },
                          { label: 'Phone', f: ext.phone },
                          { label: 'Address', f: ext.address },
                          { label: 'District', f: ext.district },
                          { label: 'Payment TxID', f: ext.paymentClaimTxId },
                        ].map((row) => {
                          const low = !row.f.value || row.f.confidence < 0.6;
                          return (
                            <tr key={row.label} className={low ? 'bg-amber-50/50' : ''}>
                              <td className="px-3 py-2 font-medium text-slate-700">{row.label}</td>
                              <td className="px-3 py-2 font-mono text-slate-900">
                                {row.f.value !== null ? String(row.f.value) : 'Missing'}
                              </td>
                              <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                                {Math.round(row.f.confidence * 100)}%
                              </td>
                              <td className="px-3 py-2 text-slate-600">{row.f.evidence}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Optional Edit Override */}
                  {editingMode && (
                    <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Product Code</label>
                        <input
                          value={editCode}
                          onChange={(e) => setEditCode(e.target.value)}
                          placeholder="e.g. A12"
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Quantity</label>
                        <input
                          type="number"
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Phone</label>
                        <input
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Full Address</label>
                        <input
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            saveLearningAlias(
                              `correction_${selected.id}`,
                              `Corrected ${selected.senderHandle}: code=${editCode || ext.productCode.value}, addr=${editAddress}`
                            )
                          }
                          className="text-xs font-semibold text-emerald-800 hover:underline"
                        >
                          Save correction as shop learning alias
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Approve / Edit / Reject Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={selected.status === 'Converted'}
                      onClick={() => {
                        const res = approveMessageToOrder(
                          selected.id,
                          editingMode
                            ? {
                                productCode: editCode || undefined,
                                address: editAddress || undefined,
                                phone: editPhone || undefined,
                                quantity: parseInt(editQty || '1', 10) || 1,
                              }
                            : undefined
                        );
                        if (res.ok) onOpenOrderTab();
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-45"
                    >
                      <Check className="h-4 w-4" />
                      {selected.status === 'Converted'
                        ? `Converted (${selected.linkedOrderId})`
                        : `${copy.approve} & Reserve Stock`}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingMode((v) => !v);
                        setEditAddress(ext.address.value ?? '');
                        setEditPhone(ext.phone.value ?? '');
                        setEditCode(ext.productCode.value ?? '');
                        setEditQty(String(ext.quantity.value ?? 1));
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {copy.edit}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        rejectExtraction(selected.id, 'Seller rejected AI draft')
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {copy.reject}
                    </button>
                  </div>

                  {/* Bilingual Reply Drafter */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Drafted Customer Reply (Requires Approval)
                      </span>
                      <div className="flex items-center gap-1 rounded bg-slate-100 p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyLang('en');
                            setReplyDraft(ext.draftReplyEn);
                          }}
                          className={`rounded px-2 py-1 ${
                            replyLang === 'en' ? 'bg-white font-semibold text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          English
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyLang('bn');
                            setReplyDraft(ext.draftReplyBn);
                          }}
                          className={`rounded px-2 py-1 ${
                            replyLang === 'bn' ? 'bg-white font-semibold text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          বাংলা
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={activeReplyText}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {selected.replySentText ? 'Last reply sent via simulated channel' : 'Not sent yet'}
                      </span>
                      <button
                        type="button"
                        onClick={() => sendApprovedReply(selected.id, activeReplyText)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Approve &amp; Send Reply
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
