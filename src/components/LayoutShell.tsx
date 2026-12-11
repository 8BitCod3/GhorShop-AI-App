import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutShellProps {
  children: React.ReactNode;
  primaryCtaLabel?: string;
  primaryCtaTo?: string;
}

export const PublicTopBar: React.FC<{
  ctaLabel?: string;
  ctaTo?: string;
}> = ({ ctaLabel = 'Open Demo', ctaTo = '/app' }) => {
  const location = useLocation();
  const navItems = [
    { label: 'Workspace', to: '/app' },
    { label: 'Admin', to: '/admin' },
    { label: 'Architecture', to: '/architecture' },
    { label: 'Docs', to: '/docs' },
    { label: 'Pitch', to: '/pitchdeck' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          GhorShop AI
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4 ${
                  active ? 'text-slate-900 underline' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={ctaTo}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </header>
  );
};

export const SiteFooter: React.FC = () => {
  const routes = [
    { to: '/', label: 'Home' },
    { to: '/app', label: 'Demo App' },
    { to: '/demo-user', label: 'Seller Tour' },
    { to: '/demo-admin', label: 'Demo Admin' },
    { to: '/admin', label: 'Admin Console' },
    { to: '/audit', label: 'Audit Trail' },
    { to: '/data', label: 'Data & Schema' },
    { to: '/security', label: 'Security' },
    { to: '/architecture', label: 'Architecture' },
    { to: '/docs', label: 'Docs & Tests' },
    { to: '/prompt', label: 'Master Prompt' },
    { to: '/presentation', label: 'Presentation' },
    { to: '/pitchdeck', label: 'Pitch Deck' },
  ];

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="font-display text-base font-bold text-slate-900">
              GhorShop AI
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Built for Bangladeshi home-based social sellers. Messaging, mobile wallet
              ledgers, and courier bookings run via labeled simulators in this public
              sandbox; AI extraction runs server-side with deterministic rules fallback.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4 md:grid-cols-5">
            {routes.map((r) => (
              <Link
                key={r.to}
                to={r.to}
                className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
              >
                {r.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
          <span>Timezone: Asia/Dhaka (BST) · Currency: BDT (৳)</span>
          <span>Synthetic sandbox data only · No external customer tracking</span>
        </div>
      </div>
    </footer>
  );
};

export const LayoutShell: React.FC<LayoutShellProps> = ({
  children,
  primaryCtaLabel,
  primaryCtaTo,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicTopBar ctaLabel={primaryCtaLabel} ctaTo={primaryCtaTo} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
};
