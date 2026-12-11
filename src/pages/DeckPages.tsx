import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LayoutShell } from '../components/LayoutShell';

interface Slide {
  title: string;
  subtitle: string;
  bullets: string[];
}

const PRESENTATION_SLIDES: Slide[] = [
  {
    title: '01. The Problem: Chaotic Social Commerce',
    subtitle: 'Home-based Bangladeshi sellers manage hundreds of Messenger, WhatsApp, and Live comments from a single phone.',
    bullets: [
      'Orders get buried across mixed Bangla, English, and Banglish chats.',
      'Live sessions oversell the last piece in stock.',
      'Fake or reused bKash/Nagad TxIDs slip through manual screenshot checks.',
      'Incomplete addresses cause high COD parcel returns.',
    ],
  },
  {
    title: '02. Users & Role Discipline',
    subtitle: 'Designed for one-handed speed on a 360px phone, with safe delegation as shops grow.',
    bullets: [
      'Seller (Owner): approves orders, payments, stock holds, and outbound messages.',
      'Helper: packs confirmed parcels and updates courier dispatch status.',
      'Reseller: shares catalog and submits orders with transparent commission tracking.',
      'Admin & Auditor: manage autonomy, policies, and read masked append-only logs.',
    ],
  },
  {
    title: '03. The 9-Step Core Journey',
    subtitle: 'From mixed-language message to delivered parcel without retyping.',
    bullets: [
      'Unified Inbox extraction with per-field confidence and evidence.',
      'Bilingual follow-up drafts for missing address or phone fields.',
      'Atomic stock reservation with 45-minute hold expiry.',
      'Deterministic TxID reconciliation, risk scoring, courier booking, and audit log.',
    ],
  },
  {
    title: '04. AI-Native Multi-Agent Design',
    subtitle: 'Server-side Gemini orchestration paired with a deterministic Rules fallback.',
    bullets: [
      'Order Intake, Inventory, Payment Reconciliation, Fulfilment, Reply, Content, Live, Reseller, and Trust agents.',
      'Strict JSON input/output schemas and KB-grounded citations.',
      'Every output labeled "AI" or "Rules fallback" — works even with AI disabled.',
    ],
  },
  {
    title: '05. Safety, Security & Trust',
    subtitle: 'AI proposes; humans approve every taka and stock removal.',
    bullets: [
      'Untrusted customer messages cannot alter prices, rules, or payment status.',
      'Phone numbers redacted before LLM calls and masked in audit/admin logs.',
      'Anonymous demo visitors stay isolated in browser storage with 403 DB write guard.',
    ],
  },
  {
    title: '06. Guided 3-Minute Demo Path',
    subtitle: 'Available immediately at /demo-user without login.',
    bullets: [
      'Process msg_01 (complete bKash order) end-to-end to Delivered.',
      'Test race protection on A12 Emerald Gold (only 1 piece left).',
      'Inspect duplicate TXN-BK-88412 and prompt-injection msg_06.',
    ],
  },
  {
    title: '07. Honest Limits Today',
    subtitle: 'Clear separation between Implemented, Simulated, and Planned.',
    bullets: [
      'Implemented: domain rules engine, atomic holds, server-side Gemini + fallback, 10 acceptance tests.',
      'Simulated: Facebook/WhatsApp webhooks, bKash/Nagad settlement feed, Steadfast/Pathao/RedX APIs.',
      'Planned: multi-tenant Postgres RLS auth and live carrier credentials.',
    ],
  },
  {
    title: '08. Next Steps',
    subtitle: 'Moving from verified sandbox to pilot home shops in Dhaka.',
    bullets: [
      'Connect Meta Cloud API for WhatsApp/Messenger webhooks.',
      'Integrate Steadfast and Pathao parcel booking APIs.',
      'Run legal review for Bangladesh data protection alignment.',
    ],
  },
];

const PITCH_SLIDES: Slide[] = [
  {
    title: '01. Problem',
    subtitle: 'F-commerce sellers in Bangladesh run real businesses inside chat threads never built for inventory or ledgers.',
    bullets: [
      'Manual copy-pasting from Messenger/WhatsApp into notebooks or spreadsheets.',
      'Overselling during Facebook Live broadcasts.',
      'Unverified mobile-wallet claims and costly COD returns.',
    ],
  },
  {
    title: '02. Customer',
    subtitle: 'Home-based micro-merchants (clothing, craft, homemade food) selling 10–150 parcels/week.',
    bullets: [
      'Primary operator: solo female/family entrepreneur managing orders on a smartphone.',
      'Secondary users: 1 packing helper and 1–5 community resellers.',
    ],
  },
  {
    title: '03. Solution',
    subtitle: 'GhorShop AI: an approval-first commerce workspace built natively for Bangla, English, and Banglish.',
    bullets: [
      'Zero retyping from chat to courier slip.',
      'Hard guardrails: AI never auto-confirms money or invents discounts.',
    ],
  },
  {
    title: '04. Product (Working Today)',
    subtitle: 'Full operational desk at /app with Today, Inbox, Orders, Stock, Payments, Live, Post Studio, and Resellers.',
    bullets: [
      '10-state order machine, atomic reservations, deterministic TxID ledger matching.',
      'Works cleanly even offline/AI-off via deterministic Rules fallback.',
    ],
  },
  {
    title: '05. Market Hypotheses (Labeled Assumptions)',
    subtitle: 'Assumption: Hundreds of thousands of active Facebook pages & home kitchens in Bangladesh operate informally.',
    bullets: [
      'Hypothesis: Solo sellers value time saved and avoided oversells/fraud more than generic storefront builders.',
      'Validation needed: Pilot interviews and weekly active order throughput across 20 Dhaka sellers.',
    ],
  },
  {
    title: '06. Business Model Hypotheses (Labeled Assumptions)',
    subtitle: 'Assumption: Tiered SaaS in BDT aligned to weekly order volume.',
    bullets: [
      'Hypothesis: Free starter tier up to 30 orders/month; Paid shop tier (e.g. ৳499–৳1,499/month) for Live console, resellers, and multi-helper seats.',
      'No transaction tax on seller mobile-wallet revenue.',
    ],
  },
  {
    title: '07. Go-To-Market (Labeled Assumptions)',
    subtitle: 'Hypothesis: Community-led adoption via seller groups, reseller networks, and Dhaka courier hubs.',
    bullets: [
      'Start with 1-click Live Selling comment parser and bilingual Post Studio as high-frequency hooks.',
    ],
  },
  {
    title: '08. Competition & Alternatives',
    subtitle: 'Why existing tools leave a gap for home sellers.',
    bullets: [
      'Spreadsheets & notebooks: zero stock holds, no TxID matching, easy to oversell.',
      'Full web storefronts: buyers in Bangladesh still prefer chatting in Messenger/WhatsApp.',
      'Generic AI chatbots: risky hallucinations on prices, stock, and payments.',
    ],
  },
  {
    title: '09. Roadmap',
    subtitle: 'Phased progression from sandbox to live integrations.',
    bullets: [
      'Phase A: Working core + rules fallback + audit governance (Done).',
      'Phase B: Meta WhatsApp/Messenger + Steadfast/Pathao live connectors.',
      'Phase C: Multi-shop Postgres RLS & pilot cohort onboarding.',
    ],
  },
  {
    title: '10. Ask',
    subtitle: 'Pilot partnerships & integration sandboxes.',
    bullets: [
      'Seeking 10–20 home-based Dhaka sellers for workflow validation.',
      'Merchant sandbox access with local courier & mobile-wallet aggregators.',
    ],
  },
];

const DeckViewer: React.FC<{
  heading: string;
  slides: Slide[];
}> = ({ heading, slides }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);

  const current = slides[index];

  return (
    <LayoutShell primaryCtaLabel="Open Demo" primaryCtaTo="/app">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{heading}</span>
          <span className="font-mono tabular-nums">
            Slide {index + 1} / {slides.length} · Use ← / → arrow keys
          </span>
        </div>

        <div className="mt-4 min-h-[340px] rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {current.title}
            </h1>
            <p className="mt-2 text-base text-slate-600">{current.subtitle}</p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-800 list-disc pl-5">
              {current.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <div className="flex gap-1">
              {slides.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 w-5 rounded-full transition-colors ${
                    i === index ? 'bg-emerald-800' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={index === slides.length - 1}
              onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
};

export const PresentationPage: React.FC = () => (
  <DeckViewer heading="Product & Architecture Presentation" slides={PRESENTATION_SLIDES} />
);

export const PitchDeckPage: React.FC = () => (
  <DeckViewer heading="Investor & Partner Pitch Deck (Hypotheses Labeled)" slides={PITCH_SLIDES} />
);
