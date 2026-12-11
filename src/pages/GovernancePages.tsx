import React from 'react';
import { Download } from 'lucide-react';
import { LayoutShell } from '../components/LayoutShell';
import { useStore } from '../state/StoreContext';

const DATA_DICTIONARY: Array<{
  table: string;
  purpose: string;
  keyFields: string;
  retention: string;
}> = [
  { table: 'shops', purpose: 'Tenant root configuration, timezone, BDT rates, autonomy policy', keyFields: 'id (PK), aiEnabled, dhakaDeliveryMinor', retention: 'Account lifetime' },
  { table: 'memberships', purpose: 'User-to-shop RBAC mapping (seller, helper, reseller, admin, auditor)', keyFields: 'id, shop_id (FK), role', retention: 'Until removed' },
  { table: 'customers', purpose: 'Shop-scoped buyer records with masked display & delivery history', keyFields: 'id, shop_id, phoneMasked, failedDeliveriesCount', retention: '24 months or on erasure request' },
  { table: 'consents', purpose: 'Explicit purpose & opt-in records per customer', keyFields: 'id, shop_id, customer_id, purpose, granted', retention: '5 years (audit proof)' },
  { table: 'products', purpose: '12 seeded clothing & homemade food items with live codes', keyFields: 'id, shop_id, code (UNIQUE), category', retention: 'Catalog lifetime' },
  { table: 'variants', purpose: 'SKU stock counts (on_hand, reserved) and minor-unit price', keyFields: 'id, product_id, sku, onHand, reserved', retention: 'Catalog lifetime' },
  { table: 'stock_movements', purpose: 'Append-only delta log (reserve, release, ship, return)', keyFields: 'id, variant_id, delta, reason, actor', retention: '7 years' },
  { table: 'reservations', purpose: 'Time-bounded stock holds linked to draft/reserved orders', keyFields: 'id, order_id, variant_id, expiresAt, status', retention: '90 days' },
  { table: 'messages', purpose: 'Unified inbox messages with idempotent event_id and extractions', keyFields: 'id, event_id (UNIQUE), channel, rawText', retention: '12 months' },
  { table: 'orders', purpose: 'Core 10-state commerce ledger in integer BDT minor units', keyFields: 'id, shop_id, orderNumber, status, totalMinor', retention: '7 years (tax/accounting)' },
  { table: 'order_items', purpose: 'Line items pinned to unit price snapshot', keyFields: 'id, order_id, variant_id, quantity, unitPriceMinor', retention: '7 years' },
  { table: 'order_events', purpose: 'Valid state-transition timeline with actor & reason', keyFields: 'id, order_id, fromStatus, toStatus, actor', retention: '7 years' },
  { table: 'payments', purpose: 'Mobile-wallet settlement ledger (bKash, Nagad, Rocket)', keyFields: 'id, txId (UNIQUE), amountMinor, claimedByOrderId', retention: '7 years' },
  { table: 'reconciliations', purpose: 'Deterministic match outcomes (Matched/Partial/Duplicate/Not found)', keyFields: 'id, order_id, ledger_entry_id, result', retention: '7 years' },
  { table: 'shipments', purpose: 'Courier booking, zone rate, tracking code & delay alerts', keyFields: 'id, order_id, courier, trackingCode, status', retention: '3 years' },
  { table: 'resellers', purpose: 'Reseller profiles & basis-point commission rates', keyFields: 'id, shop_id, commissionRateBps', retention: 'Account lifetime' },
  { table: 'commissions', purpose: 'Commission lifecycle (Pending -> Payable -> Paid)', keyFields: 'id, reseller_id, order_id, amountMinor, status', retention: '7 years' },
  { table: 'posts', purpose: 'AI Post Studio drafts verified against live price & stock', keyFields: 'id, product_id, priceVerifiedMinor, stockSnapshot', retention: '12 months' },
  { table: 'knowledge_entries', purpose: 'Versioned shop policies, rates, and prohibited claims', keyFields: 'id, category, version, effectiveDate, status', retention: 'Versioned archive' },
  { table: 'memory_items', purpose: 'Customer, shop, and seller-corrected learning aliases', keyFields: 'id, shop_id, layer, key, value', retention: 'Editable / deletable anytime' },
  { table: 'automations', purpose: '9 workflow rules with approval gates and toggle state', keyFields: 'id, trigger, approvalRule, enabled', retention: 'Shop lifetime' },
  { table: 'automation_runs', purpose: 'Idempotent execution log preventing duplicate actions', keyFields: 'id, rule_id, idempotencyKey (UNIQUE), status', retention: '12 months' },
  { table: 'agent_runs', purpose: 'AI & rules fallback traces with confidence & sources', keyFields: 'id, agentName, mode, confidence, durationMs', retention: '12 months' },
  { table: 'approvals', purpose: 'Human-in-the-loop approval queue', keyFields: 'id, type, targetId, status, decidedBy', retention: '5 years' },
  { table: 'audit_events', purpose: 'Append-only masked compliance log', keyFields: 'id, actor, action, beforeSummary, afterSummary', retention: '7 years' },
  { table: 'incidents', purpose: 'Prompt injection flags, courier delays & user mistake reports', keyFields: 'id, severity, title, status', retention: '5 years' },
];

export const DataPage: React.FC = () => {
  const { state } = useStore();

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghorshop-${state.shop.id}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <LayoutShell primaryCtaLabel="Open Demo" primaryCtaTo="/app">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Data Model, Sovereignty &amp; Retention
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Every shop owns its data, exports it in open JSON anytime, and isolates records by shop_id.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            <Download className="h-4 w-4" />
            Export Shop Sandbox JSON
          </button>
        </div>

        {/* Entity Relationship SVG */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 overflow-x-auto">
          <h2 className="font-display text-base font-bold text-slate-900">
            Entity Diagram (Shop-Scoped Isolation)
          </h2>
          <svg
            viewBox="0 0 880 230"
            className="mt-4 w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Entity relationship diagram showing shops linking to products, customers, messages, orders, payments, shipments, and audit events"
          >
            <rect x="20" y="85" width="130" height="54" rx="8" fill="#065f46" />
            <text x="85" y="116" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">
              shops (tenant)
            </text>

            {[
              { x: 220, y: 20, label: 'messages + kb' },
              { x: 220, y: 88, label: 'customers + consents' },
              { x: 220, y: 156, label: 'products + variants' },
            ].map((b) => (
              <g key={b.label}>
                <line x1="150" y1="112" x2={b.x} y2={b.y + 24} stroke="#94a3b8" strokeWidth="1.5" />
                <rect x={b.x} y={b.y} width="170" height="48" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                <text x={b.x + 85} y={b.y + 29} textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
                  {b.label}
                </text>
              </g>
            ))}

            <line x1="390" y1="112" x2="460" y2="112" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="460" y="85" width="150" height="54" rx="8" fill="#0f172a" />
            <text x="535" y="116" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">
              orders + reservations
            </text>

            {[
              { y: 20, label: 'payments + reconcil.' },
              { y: 88, label: 'shipments + resellers' },
              { y: 156, label: 'audit_events (append)' },
            ].map((b) => (
              <g key={b.label}>
                <line x1="610" y1="112" x2="680" y2={b.y + 24} stroke="#94a3b8" strokeWidth="1.5" />
                <rect x="680" y={b.y} width="175" height="48" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
                <text x="767" y={b.y + 29} textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
                  {b.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Data Dictionary */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Table (26 Total)</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3">Key Columns &amp; Constraints</th>
                <th className="px-4 py-3">Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DATA_DICTIONARY.map((row) => (
                <tr key={row.table}>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                    {row.table}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{row.purpose}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">{row.keyFields}</td>
                  <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{row.retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LayoutShell>
  );
};

export const SecurityPage: React.FC = () => {
  const controls = [
    { control: 'Server-side Gemini API key isolation (never sent to browser)', status: 'Implemented' },
    { control: 'PII phone redaction before LLM model calls', status: 'Implemented' },
    { control: 'Prompt-injection Trust Agent & price/payment lock', status: 'Implemented' },
    { control: 'Masked phone & address in audit & admin views', status: 'Implemented' },
    { control: 'Anonymous visitor write block (/api/demo/anonymous-write-guard -> 403)', status: 'Implemented' },
    { control: 'Rate limiting & baseline security headers on /api/*', status: 'Implemented' },
    { control: 'Role-based action guards (Seller, Helper, Reseller, Admin, Auditor)', status: 'Simulated (client demo)' },
    { control: 'Multi-tenant Postgres Row-Level Security (RLS) & JWT sessions', status: 'Planned' },
    { control: 'Live bKash/Nagad webhook signature verification', status: 'Planned' },
  ];

  const roleMatrix = [
    { role: 'Seller (Owner)', inbox: 'Full', stock: 'Full', payments: 'Approve', ship: 'Book/Update', admin: 'No' },
    { role: 'Helper', inbox: 'Read', stock: 'Read', payments: 'No', ship: 'Pack & Ship', admin: 'No' },
    { role: 'Reseller', inbox: 'Own', stock: 'Read', payments: 'View Comm.', ship: 'Read Own', admin: 'No' },
    { role: 'Platform Admin', inbox: 'Masked', stock: 'Read', payments: 'Audit', ship: 'Audit', admin: 'Full' },
    { role: 'Auditor', inbox: 'Masked Read', stock: 'Read', payments: 'Read', ship: 'Read', admin: 'Read-Only' },
  ];

  return (
    <LayoutShell primaryCtaLabel="Open Audit Log" primaryCtaTo="/audit">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Security, Privacy &amp; Responsible AI
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Controls are labeled truthfully as Implemented, Simulated, or Planned. Hosting runs on Google Cloud Run (asia-northeast1) — not claimed as in-country Bangladesh hosting.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>Legal &amp; Compliance Notice:</strong> GhorShop AI is designed with
          Bangladesh personal data protection principles and consumer protection norms in
          mind (minimal data collection, consent records, erasure/export, no unverified
          claims). This is engineering design intent requiring formal legal review, not
          certified regulatory compliance.
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Security Control</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {controls.map((c) => (
                <tr key={c.control}>
                  <td className="px-4 py-3 text-slate-800">{c.control}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                    {c.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3 font-display text-base font-bold">
            Role Access Matrix
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Inbox</th>
                <th className="px-4 py-2.5">Stock</th>
                <th className="px-4 py-2.5">Payments</th>
                <th className="px-4 py-2.5">Fulfilment</th>
                <th className="px-4 py-2.5">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roleMatrix.map((r) => (
                <tr key={r.role}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{r.role}</td>
                  <td className="px-4 py-2.5">{r.inbox}</td>
                  <td className="px-4 py-2.5">{r.stock}</td>
                  <td className="px-4 py-2.5">{r.payments}</td>
                  <td className="px-4 py-2.5">{r.ship}</td>
                  <td className="px-4 py-2.5">{r.admin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LayoutShell>
  );
};

export const ArchitecturePage: React.FC = () => {
  return (
    <LayoutShell primaryCtaLabel="Open Demo" primaryCtaTo="/app">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            System, Agent &amp; Order-State Architecture
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Typed server-side orchestration with deterministic domain invariants and replaceable provider adapters.
          </p>
        </div>

        {/* Multi-Agent Diagram */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            1. Orchestrator &amp; Typed Sub-Agents
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {[
              { name: 'Orchestrator', rule: 'Classifies event, enforces step limit, escalates conflicts.' },
              { name: 'Order Intake Agent', rule: 'Bangla/Banglish normalizer, BD district parser, catalog matcher.' },
              { name: 'Trust Agent', rule: 'Flags prompt injection, redacts PII, blocks unauthorized actions.' },
              { name: 'Inventory Agent', rule: 'Atomic stock check, 45m hold creation, expired hold release.' },
              { name: 'Payment Reconciliation Agent', rule: 'Deterministic TxID/amount matching; LLM never marks paid.' },
              { name: 'Fulfilment & Reply Agents', rule: 'Zone-based courier selection + KB-grounded EN/BN replies.' },
            ].map((a) => (
              <div key={a.name} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-display text-sm font-bold text-slate-900">{a.name}</div>
                <p className="mt-1 text-slate-600">{a.rule}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 10-State Order Machine */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            2. Enforced 10-State Order Machine
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-mono">
            {[
              'Draft',
              'Awaiting info',
              'Reserved',
              'Payment review',
              'Confirmed',
              'Packed',
              'Shipped',
              'Delivered',
            ].map((st, idx) => (
              <React.Fragment key={st}>
                <span className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold text-slate-900">
                  {st}
                </span>
                {idx < 7 && <span className="text-slate-400">&rarr;</span>}
              </React.Fragment>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-600">
            Terminal recovery branches: any pre-shipment order may transition to{' '}
            <strong>Cancelled</strong> (releasing stock holds); Shipped or Delivered orders
            may transition to <strong>Returned</strong> (restoring on-hand stock).
          </p>
        </div>
      </div>
    </LayoutShell>
  );
};
