import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Compass,
  CreditCard,
  Inbox,
  LayoutDashboard,
  MoreHorizontal,
  Play,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { UI_COPY } from '../domain/i18n';
import { UserRole } from '../domain/types';
import { useStore } from '../state/StoreContext';
import { EventSimulatorModal } from '../components/workspace/EventSimulatorModal';
import { GuidedTourBanner } from '../components/workspace/GuidedTourBanner';
import { InboxView, TodayView } from '../components/workspace/TodayAndInbox';
import {
  OrdersView,
  PaymentsView,
  StockView,
} from '../components/workspace/OrdersStockPayments';
import { MoreModulesView } from '../components/workspace/MoreModules';

type WorkspaceTab = 'today' | 'inbox' | 'orders' | 'stock' | 'payments' | 'more';

export const AppWorkspace: React.FC<{ startWithTour?: boolean }> = ({
  startWithTour = false,
}) => {
  const {
    state,
    lastError,
    lastNotice,
    clearFeedback,
    setLanguage,
    setRole,
    resetDemo,
    toggleAiEnabled,
  } = useStore();
  const copy = UI_COPY[state.language];

  const [tab, setTab] = useState<WorkspaceTab>('today');
  const [tourOpen, setTourOpen] = useState(startWithTour);
  const [simOpen, setSimOpen] = useState(false);

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'today', label: copy.navToday, icon: LayoutDashboard },
    { id: 'inbox', label: copy.navInbox, icon: Inbox },
    { id: 'orders', label: copy.navOrders, icon: ShoppingBag },
    { id: 'stock', label: copy.navStock, icon: Boxes },
    { id: 'payments', label: copy.navPayments, icon: CreditCard },
    { id: 'more', label: copy.navMore, icon: MoreHorizontal },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 md:pb-0">
      {/* Compact Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="font-display text-base font-bold text-slate-900 whitespace-nowrap shrink-0"
            >
              {copy.appName}
            </Link>
            <span className="hidden sm:inline text-xs text-slate-400">|</span>
            <span className="hidden sm:inline text-xs text-slate-600 truncate">
              {state.language === 'bn' ? state.shop.nameBn : state.shop.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Active demo role"
              value={state.currentRole}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            >
              <option value="seller">Seller</option>
              <option value="helper">Helper</option>
              <option value="reseller">Reseller</option>
              <option value="admin">Admin</option>
              <option value="auditor">Auditor</option>
            </select>

            <button
              type="button"
              onClick={() => setLanguage(state.language === 'en' ? 'bn' : 'en')}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              {state.language === 'en' ? 'বাংলা' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setSimOpen(true)}
              className="hidden sm:inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              {copy.eventSimulator}
            </button>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              title={copy.resetDemo}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{copy.resetDemo}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-3 py-4 sm:px-6">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-56 md:shrink-0 md:flex-col md:justify-between">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-700 hover:bg-slate-200/60'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="pt-4 border-t border-slate-200 mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="flex w-full min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Compass className="h-4 w-4 text-emerald-700" />
                {copy.guidedTour}
              </button>

              <button
                type="button"
                onClick={toggleAiEnabled}
                className="flex w-full min-h-[38px] items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>{state.shop.aiEnabled ? copy.aiActive : copy.aiDisabled}</span>
                <span className="font-mono text-[11px] font-bold">
                  {state.shop.aiEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-200 pt-4 text-xs text-slate-600">
            <Link to="/admin" className="block hover:text-slate-900 hover:underline">
              Admin Console
            </Link>
            <Link to="/audit" className="block hover:text-slate-900 hover:underline">
              Audit &amp; Agent Traces
            </Link>
            <Link to="/docs" className="block hover:text-slate-900 hover:underline">
              Docs &amp; Tests
            </Link>
            <Link to="/" className="block hover:text-slate-900 hover:underline">
              Public Home
            </Link>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="min-w-0 flex-1">
          {/* Mobile secondary actions */}
          <div className="mb-3 flex flex-wrap items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setSimOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Play className="h-3.5 w-3.5" />
              {copy.eventSimulator}
            </button>
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <Compass className="h-3.5 w-3.5" />
              {copy.guidedTour}
            </button>
          </div>

          {state.currentRole === 'auditor' && (
            <div className="mb-4 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800">
              {copy.readOnlyAuditor}
            </div>
          )}

          {lastError && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
            >
              <span>
                <strong>{copy.errorBanner}</strong> {lastError}
              </span>
              <button
                type="button"
                onClick={clearFeedback}
                className="font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {lastNotice && !lastError && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              <span>{lastNotice}</span>
              <button
                type="button"
                onClick={clearFeedback}
                className="font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          <GuidedTourBanner
            open={tourOpen}
            onClose={() => setTourOpen(false)}
            onSelectTab={(t) => setTab(t)}
          />

          {tab === 'today' && <TodayView onNavigateTab={(t) => setTab(t)} />}
          {tab === 'inbox' && <InboxView onOpenOrderTab={() => setTab('orders')} />}
          {tab === 'orders' && <OrdersView />}
          {tab === 'stock' && <StockView />}
          {tab === 'payments' && <PaymentsView />}
          {tab === 'more' && <MoreModulesView />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Single-line, <= 64px height) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 backdrop-blur-sm md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium ${
                active ? 'text-emerald-800 font-semibold' : 'text-slate-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <EventSimulatorModal open={simOpen} onClose={() => setSimOpen(false)} />
    </div>
  );
};
