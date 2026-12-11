import { Language, OrderStatus } from './types';

export const STATUS_LABELS: Record<OrderStatus, { en: string; bn: string }> = {
  Draft: { en: 'Draft', bn: 'খসড়া' },
  'Awaiting info': { en: 'Awaiting info', bn: 'তথ্যের অপেক্ষায়' },
  Reserved: { en: 'Reserved', bn: 'স্টক সংরক্ষিত' },
  'Payment review': { en: 'Payment review', bn: 'পেমেন্ট যাচাই' },
  Confirmed: { en: 'Confirmed', bn: 'নিশ্চিত' },
  Packed: { en: 'Packed', bn: 'প্যাক করা' },
  Shipped: { en: 'Shipped', bn: 'পাঠানো হয়েছে' },
  Delivered: { en: 'Delivered', bn: 'ডেলিভারি সম্পন্ন' },
  Returned: { en: 'Returned', bn: 'ফেরত এসেছে' },
  Cancelled: { en: 'Cancelled', bn: 'বাতিল' },
};

export const UI_COPY: Record<
  Language,
  {
    appName: string;
    navToday: string;
    navInbox: string;
    navOrders: string;
    navStock: string;
    navPayments: string;
    navMore: string;
    resetDemo: string;
    guidedTour: string;
    eventSimulator: string;
    aiActive: string;
    aiDisabled: string;
    approve: string;
    edit: string;
    reject: string;
    save: string;
    cancel: string;
    searchPlaceholder: string;
    todayTitle: string;
    todaySubtitle: string;
    urgentActions: string;
    inboxTitle: string;
    ordersTitle: string;
    stockTitle: string;
    paymentsTitle: string;
    moreTitle: string;
    availableStock: string;
    reservedStock: string;
    onHandStock: string;
    currencyPrefix: string;
    emptyState: string;
    errorBanner: string;
    readOnlyAuditor: string;
    reportMistake: string;
  }
> = {
  en: {
    appName: 'GhorShop AI',
    navToday: 'Today',
    navInbox: 'Inbox',
    navOrders: 'Orders',
    navStock: 'Stock',
    navPayments: 'Payments',
    navMore: 'More',
    resetDemo: 'Reset demo',
    guidedTour: 'Guided tour',
    eventSimulator: 'Simulate event',
    aiActive: 'AI Active',
    aiDisabled: 'Rules fallback only',
    approve: 'Approve',
    edit: 'Edit',
    reject: 'Reject',
    save: 'Save',
    cancel: 'Cancel',
    searchPlaceholder: 'Search customer, order, tx ID, SKU...',
    todayTitle: 'Today Desk',
    todaySubtitle: 'Priority actions ranked by urgency in Dhaka time (BST)',
    urgentActions: 'Actions needing your approval',
    inboxTitle: 'Unified Inbox',
    ordersTitle: 'Order Desk',
    stockTitle: 'Inventory & Holds',
    paymentsTitle: 'Payment Tracker',
    moreTitle: 'Operations & Growth',
    availableStock: 'Available',
    reservedStock: 'Reserved',
    onHandStock: 'On hand',
    currencyPrefix: '৳',
    emptyState: 'No matching records found.',
    errorBanner: 'Action blocked by safety rule:',
    readOnlyAuditor: 'Auditor mode: read-only access enforced.',
    reportMistake: 'Report mistake',
  },
  bn: {
    appName: 'ঘরশপ এআই',
    navToday: 'আজ',
    navInbox: 'ইনবক্স',
    navOrders: 'অর্ডার',
    navStock: 'স্টক',
    navPayments: 'পেমেন্ট',
    navMore: 'আরও',
    resetDemo: 'ডেমো রিসেট',
    guidedTour: 'গাইডেড ট্যুর',
    eventSimulator: 'ইভেন্ট পাঠান',
    aiActive: 'এআই চালু',
    aiDisabled: 'রুলস ফলব্যাক চালু',
    approve: 'অনুমোদন',
    edit: 'সম্পাদনা',
    reject: 'বাতিল',
    save: 'সংরক্ষণ',
    cancel: 'বাদ দিন',
    searchPlaceholder: 'ক্রেতা, অর্ডার, ট্রানজ্যাকশন খুঁজুন...',
    todayTitle: 'আজকের ডেস্ক',
    todaySubtitle: 'জরুরি কাজগুলো অগ্রাধিকার অনুযায়ী সাজানো (ঢাকা সময়)',
    urgentActions: 'আপনার অনুমোদনের অপেক্ষায়',
    inboxTitle: 'একীভূত ইনবক্স',
    ordersTitle: 'অর্ডার ডেস্ক',
    stockTitle: 'স্টক ও হোল্ড',
    paymentsTitle: 'পেমেন্ট ট্র্যাকার',
    moreTitle: 'অপারেশন ও বিস্তার',
    availableStock: 'বিক্রয়যোগ্য',
    reservedStock: 'সংরক্ষিত',
    onHandStock: 'মোট স্টক',
    currencyPrefix: '৳',
    emptyState: 'কোনো তথ্য পাওয়া যায়নি।',
    errorBanner: 'নিরাপত্তা নীতিতে কাজটি থামানো হয়েছে:',
    readOnlyAuditor: 'অডিটর মোড: শুধুমাত্র দেখার অনুমতি আছে।',
    reportMistake: 'ভুল রিপোর্ট করুন',
  },
};

export function formatBDT(minorUnits: number): string {
  const bdt = Math.round(minorUnits / 100);
  return `৳${bdt.toLocaleString('en-US')}`;
}
