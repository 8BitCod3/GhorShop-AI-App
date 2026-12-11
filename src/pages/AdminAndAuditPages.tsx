import React, { useMemo, useState } from 'react';
import { LayoutShell } from '../components/LayoutShell';
import { AutonomyLevel, Shop } from '../domain/types';
import { useStore } from '../state/StoreContext';

export const AdminPage: React.FC<{ sandboxBanner?: boolean }> = ({
  sandboxBanner = false,
}) => {
  const {
    state,
    toggleAiEnabled,
    updateAutonomy,
    approveKnowledgeEntry,
    resolveIncident,
    resetDemo,
  } = useStore();

  const autonomyKeys: Array<{ key: keyof Shop['autonomy']; label: string }> = [
    { key: 'extraction', label: 'Order Field Extraction' },
    { key: 'reservation', label: 'Stock Hold Proposal' },
    { key: 'reply', label: 'Customer Bilingual Reply' },
    { key: 'paymentConfirm', label: 'Payment Confirmation (Locked to Approval)' },
    { key: 'releaseExpiredHold', label: 'Release Expired Holds' },
  ];

  return (
    <LayoutShell primaryCtaLabel="Open Seller App" primaryCtaTo="/app">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Platform &amp; Shop Admin Console
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {sandboxBanner
                ? 'Sandbox Admin mode active — changes apply strictly to your browser session.'
                : 'Manage shop AI policies, autonomy levels, knowledge approvals, and incidents.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAiEnabled}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold ${
                state.shop.aiEnabled
                  ? 'bg-emerald-800 text-white'
                  : 'bg-slate-200 text-slate-800'
              }`}
            >
              {state.shop.aiEnabled ? 'AI Switch: ON' : 'AI Switch: OFF (Fallback)'}
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Reset Sandbox
            </button>
          </div>
        </div>

        {/* Shop Overview KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Active Shop</div>
            <div className="mt-1 font-display text-base font-bold text-slate-900">
              {state.shop.name}
            </div>
            <div className="text-xs text-slate-500">{state.shop.location}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Agent Runs</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
              {state.agentRuns.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Blocked / Flagged Runs</div>
            <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums">
              {state.agentRuns.filter((r) => r.status === 'Blocked').length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Open Incidents</div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {state.incidents.filter((i) => i.status !== 'Resolved').length}
            </div>
          </div>
        </div>

        {/* Autonomy Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Agent Autonomy Governance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Money movement, outbound customer replies, and PII deletion always enforce human approval.
          </p>
          <div className="mt-4 divide-y divide-slate-100">
            {autonomyKeys.map(({ key, label }) => {
              const locked = key === 'paymentConfirm' || key === 'reply';
              return (
                <div
                  key={key}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm font-medium text-slate-900">{label}</div>
                  <select
                    disabled={locked}
                    value={state.shop.autonomy[key]}
                    onChange={(e) =>
                      updateAutonomy(key, e.target.value as AutonomyLevel)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:bg-slate-100"
                  >
                    <option value="suggest">Suggest only</option>
                    <option value="draft_approve">Draft and await approval</option>
                    <option value="auto_low_risk">Automatic (reversible low-risk)</option>
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        {/* Knowledge Review & Incidents */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Knowledge Base Governance
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {state.knowledgeEntries.map((kb) => (
                <li key={kb.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {kb.title} · v{kb.version} ({kb.status})
                    </div>
                    <div className="text-slate-500">
                      {kb.category} · Owner: {kb.owner} · {kb.effectiveDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => approveKnowledgeEntry(kb.id)}
                    className="shrink-0 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Re-approve
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Incidents &amp; Mistake Reports
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {state.incidents.map((inc) => (
                <li key={inc.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-slate-900">
                      [{inc.severity}] {inc.title} · {inc.status}
                    </div>
                    <p className="mt-0.5 text-slate-600">{inc.details}</p>
                  </div>
                  {inc.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => resolveIncident(inc.id)}
                      className="shrink-0 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Resolve
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
};

export const AuditPage: React.FC = () => {
  const { state } = useStore();
  const [query, setQuery] = useState('');

  const filteredAudits = useMemo(() => {
    if (!query.trim()) return state.auditEvents;
    const q = query.toLowerCase();
    return state.auditEvents.filter(
      (a) =>
        a.action.toLowerCase().includes(q) ||
        a.agent.toLowerCase().includes(q) ||
        a.recordId.toLowerCase().includes(q) ||
        a.afterSummary.toLowerCase().includes(q)
    );
  }, [state.auditEvents, query]);

  return (
    <LayoutShell primaryCtaLabel="Open Seller App" primaryCtaTo="/app">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Append-Only Audit Trail &amp; Agent Traces
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Read-only compliance log. Phone numbers and street addresses are masked before logging.
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action, agent, record ID..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-72"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor / Agent</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Before &rarr; After</th>
                <th className="px-4 py-3">Engine</th>
                <th className="px-4 py-3">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAudits.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                    {ev.createdAt.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {ev.actor} · {ev.agent}
                  </td>
                  <td className="px-4 py-3 font-mono">{ev.action}</td>
                  <td className="px-4 py-3 font-mono">
                    {ev.recordType}:{ev.recordId}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {ev.beforeSummary} &rarr; <strong>{ev.afterSummary}</strong>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{ev.engineVersion}</td>
                  <td className="px-4 py-3 font-semibold">{ev.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Recent Agent Execution Traces
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Agent</th>
                  <th className="px-3 py-2">Mode</th>
                  <th className="px-3 py-2">Confidence</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.agentRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{run.agentName}</td>
                    <td className="px-3 py-2">{run.mode}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {Math.round(run.confidence * 100)}%
                    </td>
                    <td className="px-3 py-2 font-semibold">{run.status}</td>
                    <td className="px-3 py-2 text-slate-700">{run.outputSummary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
};
