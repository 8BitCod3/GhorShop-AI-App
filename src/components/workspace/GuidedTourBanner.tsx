import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface TourStep {
  title: string;
  tab: 'today' | 'inbox' | 'orders' | 'stock' | 'payments' | 'more';
  body: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: '1. Today Desk — Ranked Urgent Actions',
    tab: 'today',
    body: 'Start your morning in Dhaka time: missing addresses, expiring stock holds, partial/duplicate bKash claims, and delayed parcels are ranked by urgency.',
  },
  {
    title: '2. Unified Inbox — Multilingual AI Extraction',
    tab: 'inbox',
    body: 'Select msg_01 (Nusrat Jahan) or msg_02 (Bangla missing address) or msg_06 (Prompt Injection). Inspect confidence scores, evidence, and bilingual reply drafts.',
  },
  {
    title: '3. Approve & Reserve Stock Atomically',
    tab: 'inbox',
    body: 'Click Approve on msg_01 to create an order and reserve stock with a 45-minute hold timer. Try claiming the last Emerald Jamdani twice to verify stock never goes negative.',
  },
  {
    title: '4. Payment Reconciliation — No Screenshot Trust',
    tab: 'payments',
    body: 'Check GS-1004 (Partial ৳900 vs ৳1,520) and GS-1014 (Duplicate TXN-BK-88412). A customer claim alone never marks an order paid.',
  },
  {
    title: '5. Order Risk, Courier & Bilingual Update',
    tab: 'orders',
    body: 'Open any order to inspect the Delivery Risk panel, book Steadfast/Pathao/RedX, and advance through Packed → Shipped → Delivered with full audit history.',
  },
  {
    title: '6. Live Selling, Resellers & AI Off Switch',
    tab: 'more',
    body: 'Test Live Selling comment parsing ("A12 red 2 nibo"), AI Post Studio, and toggle the AI switch off in Settings to confirm the entire flow works via Rules fallback.',
  },
];

export const GuidedTourBanner: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectTab: (tab: TourStep['tab']) => void;
}> = ({ open, onClose, onSelectTab }) => {
  const [stepIndex, setStepIndex] = useState(0);
  if (!open) return null;

  const step = TOUR_STEPS[stepIndex];

  const go = (next: number) => {
    setStepIndex(next);
    onSelectTab(TOUR_STEPS[next].tab);
  };

  return (
    <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-800">
            3-Minute Guided Tour · Step {stepIndex + 1} of {TOUR_STEPS.length}
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-slate-900">
            {step.title}
          </h3>
          <p className="mt-1 text-sm text-slate-700">{step.body}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-100"
          aria-label="Close guided tour"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab(step.tab)}
          className="text-xs font-semibold text-emerald-800 underline underline-offset-4"
        >
          Jump to {step.tab.toUpperCase()} view
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => go(stepIndex - 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <button
            type="button"
            disabled={stepIndex === TOUR_STEPS.length - 1}
            onClick={() => go(stepIndex + 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
