import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck, Smartphone } from 'lucide-react';
import { LayoutShell } from '../components/LayoutShell';

const PRODUCT_SHOWCASE = [
  {
    code: 'A12',
    name: 'Dhakai Jamdani Cotton Saree',
    price: '৳2,850',
    category: 'Clothing',
    image: '/src/assets/images/product_jamdani_saree_1796900276133.jpg',
  },
  {
    code: 'A14',
    name: 'Block-Print Cotton Kurti',
    price: '৳1,450',
    category: 'Clothing',
    image: '/src/assets/images/product_cotton_kurti_1796900277195.jpg',
  },
  {
    code: 'B04',
    name: 'Rajshahi Spicy Mango Achar',
    price: '৳420',
    category: 'Homemade Food',
    image: '/src/assets/images/product_mango_achar_1796900276425.jpg',
  },
  {
    code: 'B08',
    name: 'Pure Deshi Cow Ghee',
    price: '৳890',
    category: 'Homemade Food',
    image: '/src/assets/images/product_cow_ghee_1796900276556.jpg',
  },
];

const CORE_JOURNEY = [
  '01. Message arrives across Messenger, WhatsApp or Live comments in Bangla, English or Banglish.',
  '02. Order Intake extracts item, variant, quantity, address, phone and payment claim with per-field confidence.',
  '03. Missing details are highlighted alongside a ready-to-approve bilingual follow-up draft.',
  '04. Seller approval creates the order and reserves stock atomically with a 45-minute hold timer.',
  '05. Mobile-wallet TxID is reconciled against the ledger — screenshots alone never confirm payment.',
  '06. Delivery risk factors and courier suggestions appear before dispatch without auto-blocking buyers.',
  '07. Courier parcel is booked, tracked, and audited across every state transition.',
];

const INTEGRATION_STATUS = [
  { name: 'AI Order Intake & Content Drafting', status: 'Implemented', detail: 'Server-side Gemini API with PII redaction + deterministic Bangla/Banglish rules fallback.' },
  { name: 'Atomic Inventory, Orders & Audit Log', status: 'Implemented', detail: 'Browser-session isolated state with strict transition & non-negative stock rules.' },
  { name: 'Messenger, WhatsApp & FB Live Feeds', status: 'Simulated', detail: 'Interactive Event Simulator and 30 seeded messages across all 3 channels.' },
  { name: 'bKash, Nagad & Rocket Reconciliation', status: 'Simulated', detail: 'Deterministic ledger matching engine; live merchant webhook polling planned.' },
  { name: 'Steadfast, Pathao & RedX Booking', status: 'Simulated', detail: 'Zone-rate calculator and tracking timeline; carrier API credentials planned.' },
  { name: 'Multi-Tenant Auth & Cloud Postgres', status: 'Planned', detail: 'Public sandbox requires no login; schema & RLS policies documented at /data and /security.' },
];

export const LandingPage: React.FC = () => {
  return (
    <LayoutShell primaryCtaLabel="Open Demo App" primaryCtaTo="/app">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-emerald-800">
              Dhaka Time (BST) · BDT (৳) · Bangla, English &amp; Banglish
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl text-balance leading-[1.12]">
              Turn chaotic social chats into confirmed, paid, shipped orders.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              GhorShop AI helps Bangladeshi home-based sellers turn Messenger, WhatsApp,
              and Facebook Live comments into verified orders without retyping. AI
              proposes; you approve every taka, stock hold, and customer reply.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/demo-user"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap"
              >
                Start Guided Seller Tour
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/app"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                Open Sandbox Workspace
              </Link>
              <Link
                to="/demo-admin"
                className="inline-flex min-h-[44px] items-center rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                Admin Console
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Zero auto-confirmed payments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-emerald-700" />
                Built for 360px mobile &amp; desktop
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-700" />
                Works offline with Rules fallback
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_dhaka_atelier_1796900275747.jpg"
                alt="Bangladeshi home-based seller desk with handloom textiles, homemade pickle jars, courier slips, and mobile order app"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Seeded Shop Catalogue Strip */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Seeded Demo Shop: Amina&apos;s Ghor &amp; Craft
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              12 clothing &amp; homemade food products, 25 fictional buyers, 30 multilingual messages, and 20 orders across all 10 states.
            </p>
          </div>
          <Link
            to="/app"
            className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 whitespace-nowrap"
          >
            Inspect live inventory &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCT_SHOWCASE.map((item) => (
            <div
              key={item.code}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <div className="text-xs text-slate-500">
                  {item.code} · {item.category}
                </div>
                <div className="mt-1 font-display text-base font-semibold text-slate-900">
                  {item.name}
                </div>
                <div className="mt-2 font-mono text-sm font-semibold text-emerald-800 tabular-nums">
                  {item.price}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Journey */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                The End-to-End Core Journey
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every workflow enforces human approval before money, stock removal, or
                outbound messages leave the shop.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/architecture"
                  className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4"
                >
                  View system &amp; agent diagrams &rarr;
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8">
              <ol className="divide-y divide-slate-200 border-y border-slate-200">
                {CORE_JOURNEY.map((step) => (
                  <li key={step} className="py-3.5 text-sm text-slate-800">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Integration Status */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Honest Integration &amp; Readiness Status
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              We never claim live external partnerships or unverified metrics. Every simulated adapter is clearly labeled.
            </p>
          </div>
          <Link
            to="/docs"
            className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 whitespace-nowrap"
          >
            Run 10 acceptance tests &rarr;
          </Link>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Capability</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Scope in This Build</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INTEGRATION_STATUS.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                    {row.status}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </LayoutShell>
  );
};
