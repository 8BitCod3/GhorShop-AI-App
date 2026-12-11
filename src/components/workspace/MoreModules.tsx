import React, { useState } from 'react';
import { formatBDT } from '../../domain/i18n';
import { useStore } from '../../state/StoreContext';

type MoreSection =
  | 'shipping'
  | 'live'
  | 'studio'
  | 'resellers'
  | 'customers'
  | 'automations'
  | 'kb'
  | 'reports'
  | 'settings';

export const MoreModulesView: React.FC = () => {
  const {
    state,
    markShipmentStatus,
    addLiveComment,
    convertLiveClaimToOrder,
    createSocialPost,
    approveSocialPost,
    createResellerOrder,
    markCommissionPaid,
    toggleAutomation,
    runAutomationIdempotent,
    removeMemoryItem,
    updateShopSettings,
    toggleAiEnabled,
    deleteCustomerPersonalData,
    toggleCustomerConsent,
  } = useStore();

  const [section, setSection] = useState<MoreSection>('shipping');

  // Live commerce form
  const [liveBuyer, setLiveBuyer] = useState('Tahsin Sultana');
  const [liveComment, setLiveComment] = useState('A12 Red Crimson 1 nibo');

  // Post Studio form
  const [postProdId, setPostProdId] = useState(state.products[0]?.id ?? 'prod_01');
  const [postVarId, setPostVarId] = useState(state.variants[0]?.id ?? 'var_01a');
  const [posting, setPosting] = useState(false);

  // Reseller order form
  const [resId, setResId] = useState(state.resellers[0]?.id ?? 'res_01');
  const [resCust, setResCust] = useState('Labiba Rahman');
  const [resPhone, setResPhone] = useState('01700-000166');
  const [resAddr, setResAddr] = useState('House 18, Road 4, Banani, Dhaka');
  const [resDistrict, setResDistrict] = useState('Dhaka');

  const tabs: Array<{ id: MoreSection; label: string }> = [
    { id: 'shipping', label: 'Shipping Desk' },
    { id: 'live', label: 'Live Selling' },
    { id: 'studio', label: 'AI Post Studio' },
    { id: 'resellers', label: 'Reseller Hub' },
    { id: 'customers', label: 'Customers' },
    { id: 'automations', label: 'Automations' },
    { id: 'kb', label: 'KB & Memory' },
    { id: 'reports', label: 'Reports' },
    { id: 'settings', label: 'Settings' },
  ];

  // Reports computed strictly from stored records
  const totalRevenueMinor = state.orders
    .filter((o) => ['Confirmed', 'Packed', 'Shipped', 'Delivered'].includes(o.status))
    .reduce((acc, o) => acc + o.totalMinor, 0);
  const totalCollectedMinor = state.orders.reduce((acc, o) => acc + o.paidMinor, 0);
  const returnedCount = state.orders.filter((o) => o.status === 'Returned').length;
  const deliveredCount = state.orders.filter((o) => o.status === 'Delivered').length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Operations, Growth &amp; Governance
        </h1>
        <p className="text-xs text-slate-500">
          P1 &amp; P2 modules backed by the same shop records and audit log
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              section === t.id
                ? 'bg-emerald-800 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === 'shipping' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Shipping Desk (Simulated Couriers: Steadfast, Pathao, RedX)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Courier / Tracking</th>
                  <th className="px-3 py-2.5">Zone / Charge</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.shipments.map((s) => (
                  <tr key={s.id} className={s.status === 'Delayed' ? 'bg-amber-50/50' : ''}>
                    <td className="px-3 py-2.5 font-mono text-xs font-bold">{s.orderNumber}</td>
                    <td className="px-3 py-2.5 text-xs">
                      <strong>{s.courier}</strong> · <span className="font-mono">{s.trackingCode}</span>
                      <div className="text-slate-500">{s.lastUpdate}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono tabular-nums">
                      {s.zone} · {formatBDT(s.chargeMinor)}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold">{s.status}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            markShipmentStatus(s.id, 'In Transit', 'Dispatched from Dhaka hub')
                          }
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50"
                        >
                          In Transit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            markShipmentStatus(s.id, 'Delivered', 'Delivered & signed')
                          }
                          className="rounded bg-emerald-800 px-2.5 py-1 text-xs text-white hover:bg-emerald-900"
                        >
                          Mark Delivered
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            markShipmentStatus(s.id, 'Returned', 'Customer unreachable; returned')
                          }
                          className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                        >
                          Returned
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'live' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Facebook Live Selling Console (Simulated Comments · FCFS Queue)
            </h2>
            <p className="text-xs text-slate-500">
              Parses comments like &quot;A12 red 2 nibo&quot; deterministically and pauses claims at 0 available stock.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addLiveComment(liveBuyer, liveComment);
            }}
            className="grid gap-3 sm:grid-cols-3"
          >
            <input
              value={liveBuyer}
              onChange={(e) => setLiveBuyer(e.target.value)}
              placeholder="Buyer name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={liveComment}
              onChange={(e) => setLiveComment(e.target.value)}
              placeholder='e.g. "A12 red 2 nibo"'
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Parse Live Comment
            </button>
          </form>

          <ul className="divide-y divide-slate-100 text-sm">
            {state.liveClaims.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    Queue #{c.queuePosition} · {c.buyerHandle} ·{' '}
                    <strong className="text-slate-900">{c.status}</strong>
                  </div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    &quot;{c.rawComment}&quot; &rarr; {c.productCode} ({c.variantLabel}) × {c.quantity}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={c.status === 'Converted'}
                  onClick={() => convertLiveClaimToOrder(c.id)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
                >
                  {c.status === 'Converted' ? `Order ${c.orderId}` : 'Convert to Reserved Order'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {section === 'studio' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            AI Post Studio (Grounded in Live Price, Stock &amp; Prohibited-Claims KB)
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={postProdId}
              onChange={(e) => {
                setPostProdId(e.target.value);
                const firstVar = state.variants.find((v) => v.productId === e.target.value);
                if (firstVar) setPostVarId(firstVar.id);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>

            <select
              value={postVarId}
              onChange={(e) => setPostVarId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {state.variants
                .filter((v) => v.productId === postProdId)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({formatBDT(v.priceMinor)} · {Math.max(0, v.onHand - v.reserved)} left)
                  </option>
                ))}
            </select>

            <button
              type="button"
              disabled={posting}
              onClick={async () => {
                setPosting(true);
                await createSocialPost(postProdId, postVarId);
                setPosting(false);
              }}
              className="min-h-[40px] rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {posting ? 'Drafting...' : 'Draft EN / BN / Bilingual Captions'}
            </button>
          </div>

          <div className="space-y-3">
            {state.posts.map((post) => (
              <div key={post.id} className="rounded-lg border border-slate-200 p-3.5 text-sm space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Mode: <strong>{post.mode}</strong> · Verified Price:{' '}
                    {formatBDT(post.priceVerifiedMinor)} · Stock: {post.stockSnapshot}
                  </span>
                  <span className="font-semibold text-slate-800">{post.status}</span>
                </div>
                <p><strong>English:</strong> {post.captionEn}</p>
                <p><strong>বাংলা:</strong> {post.captionBn}</p>
                <p><strong>Bilingual:</strong> {post.captionBilingual}</p>
                {post.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => approveSocialPost(post.id)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve Caption
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'resellers' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Reseller Hub &amp; Commission Ledger
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createResellerOrder({
                resellerId: resId,
                customerName: resCust,
                phone: resPhone,
                address: resAddr,
                district: resDistrict,
                productId: 'prod_02',
                variantId: 'var_02a',
                quantity: 1,
              });
            }}
            className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3"
          >
            <select
              value={resId}
              onChange={(e) => setResId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {state.resellers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.commissionRateBps / 100}%)
                </option>
              ))}
            </select>
            <input
              value={resCust}
              onChange={(e) => setResCust(e.target.value)}
              placeholder="Buyer name"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              value={resPhone}
              onChange={(e) => setResPhone(e.target.value)}
              placeholder="Buyer phone"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              value={resAddr}
              onChange={(e) => setResAddr(e.target.value)}
              placeholder="Delivery address"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Submit Reseller Order (A14)
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">Reseller</th>
                  <th className="px-3 py-2">Order</th>
                  <th className="px-3 py-2 text-right">Order Total</th>
                  <th className="px-3 py-2 text-right">Commission</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-medium">{c.resellerName}</td>
                    <td className="px-3 py-2 font-mono text-xs">{c.orderNumber}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {formatBDT(c.orderTotalMinor)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-emerald-800">
                      {formatBDT(c.amountMinor)}
                    </td>
                    <td className="px-3 py-2 text-xs font-semibold">{c.status}</td>
                    <td className="px-3 py-2">
                      {c.status === 'Payable' && (
                        <button
                          type="button"
                          onClick={() => markCommissionPaid(c.id)}
                          className="rounded bg-slate-900 px-2.5 py-1 text-xs text-white"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'customers' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Customer Profiles &amp; Consent Governance (25 Synthetic Buyers)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Phone (Masked)</th>
                  <th className="px-3 py-2">District</th>
                  <th className="px-3 py-2 text-right">Failed Deliveries</th>
                  <th className="px-3 py-2">Marketing Consent</th>
                  <th className="px-3 py-2">Rights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.customers.slice(0, 15).map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-medium text-slate-900">{c.name}</td>
                    <td className="px-3 py-2 font-mono">{c.phoneMasked}</td>
                    <td className="px-3 py-2">{c.district}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {c.failedDeliveriesCount}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => toggleCustomerConsent(c.id)}
                        className="underline underline-offset-2 text-slate-700"
                      >
                        {c.consentMarketing ? 'Granted' : 'Withdrawn'}
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => deleteCustomerPersonalData(c.id)}
                        className="text-red-700 hover:underline"
                      >
                        Erase PII
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'automations' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Workflow Automation Centre (9 Seeded Rules · Idempotent)
          </h2>
          <div className="divide-y divide-slate-100">
            {state.automations.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {rule.name} · <span className="text-slate-500 font-normal">{rule.nameBn}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Trigger: {rule.trigger} &rarr; Action: {rule.action} ({rule.approvalRule})
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleAutomation(rule.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                      rule.enabled
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => runAutomationIdempotent(rule.id, `demo_${rule.id}`)}
                    className="min-h-[36px] rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Run / Replay
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h3 className="text-xs font-semibold text-slate-600">Recent Automation Runs</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
              {state.automationRuns.slice(0, 6).map((ar) => (
                <li key={ar.id}>
                  <strong>{ar.status}</strong> · {ar.ruleName} ·{' '}
                  <span className="font-mono text-slate-500">{ar.idempotencyKey}</span> —{' '}
                  {ar.summary}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {section === 'kb' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Approved Knowledge Base Entries
            </h2>
            <ul className="divide-y divide-slate-100 text-xs space-y-2">
              {state.knowledgeEntries.map((k) => (
                <li key={k.id} className="pt-2">
                  <div className="font-semibold text-slate-900">
                    {k.title} (v{k.version} · {k.status})
                  </div>
                  <div className="text-slate-500">
                    Category: {k.category} · Owner: {k.owner} · Effective: {k.effectiveDate}
                  </div>
                  <p className="mt-1 text-slate-700">{k.contentEn}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Memory Layers &amp; Shop Learning Log
            </h2>
            <ul className="divide-y divide-slate-100 text-xs">
              {state.memoryItems.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div>
                    <div className="font-semibold text-slate-900">
                      [{m.layer}] {m.key}
                    </div>
                    <div className="text-slate-700">{m.value}</div>
                    <div className="text-slate-400">{m.source}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMemoryItem(m.id)}
                    className="text-red-700 hover:underline shrink-0"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {section === 'reports' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Shop Performance Report (Computed Only from Stored Records)
          </h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Confirmed Gross Sales</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                {formatBDT(totalRevenueMinor)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Digital Wallet Collected</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-800 tabular-nums">
                {formatBDT(totalCollectedMinor)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Delivered Parcels</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                {deliveredCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-xs text-slate-500">Returned Parcels</div>
              <div className="mt-1 font-mono text-xl font-bold text-red-700 tabular-nums">
                {returnedCount}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'settings' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Shop Settings &amp; AI Off Switch
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Shop Name</label>
              <input
                value={state.shop.name}
                onChange={(e) => updateShopSettings({ name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Dhaka Delivery Charge (BDT)
              </label>
              <input
                type="number"
                value={Math.round(state.shop.dhakaDeliveryMinor / 100)}
                onChange={(e) =>
                  updateShopSettings({
                    dhakaDeliveryMinor: Math.max(0, parseInt(e.target.value || '0', 10)) * 100,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                AI Assistant Master Switch
              </div>
              <div className="text-xs text-slate-500">
                Turn off to force deterministic Rules fallback across all agents.
              </div>
            </div>
            <button
              type="button"
              onClick={toggleAiEnabled}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold ${
                state.shop.aiEnabled
                  ? 'bg-emerald-800 text-white'
                  : 'bg-slate-200 text-slate-800'
              }`}
            >
              {state.shop.aiEnabled ? 'AI Enabled' : 'AI Disabled (Rules Fallback)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
