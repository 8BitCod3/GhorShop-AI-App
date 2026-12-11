import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { LayoutShell } from '../components/LayoutShell';
import { AcceptanceTestResult, runAllAcceptanceTests } from '../domain/acceptanceTests';

const DECISIONS_LOG = [
  {
    id: 'DEC-01',
    decision: 'Runtime & Persistence Adaptation',
    choice: 'Express server + Vite React SPA + browser-session localStorage sandbox',
    rationale:
      'Adapted the deployment template to AI Studio Build native Node/Express/Vite runtime so public visitors require zero login and mutate only isolated browser-session state, while /api/demo/anonymous-write-guard enforces 403 Forbidden for anonymous DB writes.',
  },
  {
    id: 'DEC-02',
    decision: 'Monetary Precision',
    choice: 'Integer minor units (paisa = BDT × 100)',
    rationale: 'Prevents floating-point rounding drift in subtotal, delivery charge, and basis-point reseller commissions.',
  },
  {
    id: 'DEC-03',
    decision: 'AI Provider & Fallback Policy',
    choice: 'Server-side @google/genai (gemini-4-hydrogen) with deterministic rules fallback',
    rationale: 'PII phones are redacted before external model calls; if GEMINI_API_KEY is absent, rate-limited, or switched off, all extraction, drafting, and live-comment parsing execute deterministically.',
  },
  {
    id: 'DEC-04',
    decision: 'Payment & Prompt-Injection Safety',
    choice: 'Deterministic TxID reconciliation + Trust Agent guard',
    rationale: 'Untrusted customer text or screenshots never change prices, permissions, or payment status.',
  },
];

export const DocsPage: React.FC = () => {
  const [results, setResults] = useState<AcceptanceTestResult[]>([]);
  const [running, setRunning] = useState(false);

  const executeTests = async () => {
    setRunning(true);
    const res = await runAllAcceptanceTests(async () => {
      const r = await fetch('/api/demo/anonymous-write-guard', { method: 'POST' });
      return { status: r.status };
    });
    setResults(res);
    setRunning(false);
  };

  useEffect(() => {
    executeTests();
  }, []);

  const passedCount = results.filter((r) => r.passed).length;

  return (
    <LayoutShell primaryCtaLabel="Open Demo" primaryCtaTo="/app">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Documentation, Decisions Log &amp; Acceptance Tests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            User guide, adapter contracts, responsible AI policy, and live executable verification of all 10 acceptance criteria.
          </p>
        </div>

        {/* Live Executable Acceptance Tests */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Live Acceptance Test Suite ({passedCount}/{results.length} Passed)
              </h2>
              <p className="text-xs text-slate-500">
                Executed directly against pure domain logic, seed state, and live Express security endpoints.
              </p>
            </div>
            <button
              type="button"
              disabled={running}
              onClick={executeTests}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Running...' : 'Re-run All 10 Tests'}
            </button>
          </div>

          <ul className="mt-3 divide-y divide-slate-100">
            {results.map((t) => (
              <li key={t.id} className="flex items-start gap-3 py-3 text-sm">
                {t.passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-slate-900">
                    {t.id}. {t.name} —{' '}
                    <span className={t.passed ? 'text-emerald-700' : 'text-red-700'}>
                      {t.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{t.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Decisions Log */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Decisions Log
          </h2>
          <div className="divide-y divide-slate-100">
            {DECISIONS_LOG.map((d) => (
              <div key={d.id} className="py-3 text-sm">
                <div className="font-semibold text-slate-900">
                  {d.id}: {d.decision} — {d.choice}
                </div>
                <p className="mt-1 text-xs text-slate-600">{d.rationale}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Guides & Contracts */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs text-slate-700">
            <h3 className="font-display text-base font-bold text-slate-900">
              Seller &amp; Admin Guide
            </h3>
            <p>1. Open /demo-user for the 3-minute guided tour through Amina&apos;s Ghor &amp; Craft.</p>
            <p>2. Use Unified Inbox to review AI/Fallback extractions, edit missing addresses, and approve stock holds.</p>
            <p>3. Use Payment Tracker to verify TxIDs against the ledger before confirming orders.</p>
            <p>4. Toggle the AI Off Switch in Settings or /admin anytime to verify Rules fallback continuity.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs text-slate-700">
            <h3 className="font-display text-base font-bold text-slate-900">
              API &amp; Adapter Contracts &amp; Known Limits
            </h3>
            <p><strong>POST /api/ai/orchestrate:</strong> Server-side Order Intake + Trust Agent + Rules fallback.</p>
            <p><strong>POST /api/ai/content:</strong> Catalog-grounded EN/BN social post drafting.</p>
            <p><strong>Simulated Adapters:</strong> Meta Messenger/WhatsApp, Facebook Live comments, bKash/Nagad/Rocket webhooks, and Steadfast/Pathao/RedX courier APIs.</p>
            <p><strong>Limitation:</strong> Multi-user server Postgres persistence is planned; sandbox state persists per browser.</p>
          </div>
        </section>
      </div>
    </LayoutShell>
  );
};

const MASTER_PROMPT_VERBATIM = `# MASTER PROMPT: GhorShop AI

## 0. Role and operating rules
Act as a principal product engineer, AI architect, UX lead and security reviewer. Build and deploy GhorShop AI ("ghor" means home in Bangla), a working web product for Bangladeshi-origin home-based sellers who sell through Facebook, Facebook Live and WhatsApp.

## 1. Vision, users and problem
Vision: turn a chaotic inbox into a controlled business. A seller should go from a customer's mixed Bangla, English or Banglish message to a confirmed, paid, shipped order without retyping anything.
Users: Seller (owner), Helper, Reseller, Platform admin, Auditor.
Product principle: AI proposes, the seller approves anything involving money, stock removal, customer messages or personal data.

## 2. The core journey
1. Message arrives in Unified Inbox (Messenger, WhatsApp, Live comments).
2. AI extracts customer name, phone, address, district, item, variant, quantity, price, delivery preference and payment claim, with confidence per field.
3. Missing or low-confidence fields highlighted; bilingual follow-up drafted.
4. On approval, order is created and stock is reserved with expiry timer.
5. Payment reconciled against ledger (Matched, Partial, Duplicate, Not found, Needs review). Screenshot/claim alone never marks paid.
6. Delivery risk panel explains factors and suggests action; never blocks automatically.
7. Courier booking & tracking timeline created.
8. Customer receives approved bilingual update.
9. Dashboard, inventory, ledger and audit trail update from the same records.`;

export const PromptPage: React.FC = () => {
  return (
    <LayoutShell primaryCtaLabel="Open Demo" primaryCtaTo="/app">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-4">
        <h1 className="font-display text-3xl font-bold text-slate-900">
          Master Prompt Specification
        </h1>
        <p className="text-sm text-slate-600">
          Public specification reference with zero API keys or environment secrets.
        </p>
        <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-5 font-mono text-xs leading-relaxed text-slate-800">
          {MASTER_PROMPT_VERBATIM}
        </pre>
      </div>
    </LayoutShell>
  );
};
