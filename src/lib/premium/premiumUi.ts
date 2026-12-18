/*
 * Heart Apps Premium: what each app hands the shared screens so they wear the app's own look. MASTER COPY in
 * Tools\expo\premium\ (see premium.ts).
 *
 * The screens own the structure, the words and the rules; the app owns the colours, the type and the icons. Watch
 * Heart's foil gold and marquee face, Prompt Heart's champagne gold, Kural Heart's palm-leaf paper and Story Heart's
 * Endpapers all go in through here, so nothing in the shared copy decides a look.
 */
import type { ComponentType, ReactNode } from 'react';
import type { TextProps } from 'react-native';

export type PremiumIcon = 'check' | 'star' | 'heart' | 'cup' | 'restore' | 'open' | 'close' | 'warning';

export type PremiumUi = {
  /** The app's own Text (it carries the app's font scaling and Tamil handling). */
  Text: ComponentType<TextProps>;
  colors: {
    bg: string;
    card: string;
    line: string;
    text: string;
    muted: string;
    accent: string;
    /** Text and icons on the accent. */
    accentInk: string;
    /** Premium's own colour (the theme's `premium`), apart from the accent so it reads beside any accent. */
    premium: string;
    premiumInk: string;
    premiumSoft: string;
    /** Errors and billing problems. */
    danger: string;
  };
  fonts: {
    /** The screen's big title: the app's display face. */
    title: string;
    body: string;
    bodyStrong: string;
    /** Inigo's name under his note. Leave it out to use bodyStrong. */
    signature?: string;
  };
  /** Corner radius of cards and buttons. */
  radius: number;
  /** The app's icon set (Ionicons in every Heart App today). */
  icon: (name: PremiumIcon, color: string, size: number) => ReactNode;
};

/** One Premium extra on the Premium screen: what it is, and a small preview drawn by the app. */
export type PremiumExtra = {
  key: string;
  title: string;
  body: string;
  preview?: ReactNode;
  /** Shown as "Coming in the next update" until it ships, so nothing is sold before it exists. */
  soon?: boolean;
};

/** Every word on the shared screens. English by default; Kural Heart passes its Tamil. */
export type PremiumCopy = {
  premiumTitle: (app: string) => string;
  /** Inigo's short note at the top of the Premium screen, before someone has Premium. */
  premiumNote: (app: string) => string;
  staysFree: string;
  signedBy: string;
  whatYouGet: string;
  monthly: string;
  yearly: string;
  lifetime: string;
  perMonth: (price: string) => string;
  perYear: (price: string) => string;
  once: string;
  oncePrice: (price: string) => string;
  bestValue: string;
  save: (percent: number) => string;
  trialThen: (days: number, price: string, period: 'month' | 'year') => string;
  startTrial: (days: number) => string;
  subscribe: (price: string, period: 'month' | 'year') => string;
  buyOnce: (price: string) => string;
  restore: string;
  manage: string;
  restoredNone: string;
  restoredFound: string;
  terms: string;
  youHave: string;
  active: string;
  paymentProblem: string;
  plan: string;
  renews: string;
  ends: string;
  kinds: Record<'monthly' | 'yearly' | 'lifetime' | 'grand_patron' | 'account', string>;
  billingIssue: string;
  alreadySubscribed: string;
  pending: string;
  thanks: string;
  unavailable: (app: string) => string;
  tryAgain: string;
  soon: string;
  supportTitle: string;
  supportWhy: string;
  supportPlain: (app: string) => string;
  levels: Record<'supporter' | 'patron' | 'grand_patron', { name: string; line: string }>;
  chaiName: string;
  chaiLine: string;
  chais: (n: number) => string;
  yours: string;
  buy: (price: string) => string;
  yourBadge: string;
  showBadge: string;
  showBadgeHint: string;
  badgeShows: string;
  supportUnavailable: (app: string) => string;
};

export const PREMIUM_COPY_EN: PremiumCopy = {
  premiumTitle: (app) => `${app} Premium`,
  premiumNote: (app) =>
    `I make ${app} on my own, free and without ads. Premium is a few extras for people who want more, and it helps me keep making the apps.`,
  staysFree: 'Everything you use today stays free.',
  signedBy: 'Inigo',
  whatYouGet: 'What Premium adds',
  monthly: 'Monthly',
  yearly: 'Yearly',
  lifetime: 'Once',
  perMonth: (p) => `${p} a month`,
  perYear: (p) => `${p} a year`,
  once: 'Pay once, keep it',
  oncePrice: (p) => p,
  bestValue: 'Best value',
  save: (n) => `Save ${n}%`,
  trialThen: (d, p, period) => `${d} days free, then ${p} a ${period}`,
  startTrial: (d) => `Start ${d} days free`,
  subscribe: (p, period) => `Subscribe for ${p} a ${period}`,
  buyOnce: (p) => `Buy for ${p}`,
  restore: 'Restore purchases',
  manage: 'Manage subscription',
  restoredNone: 'No earlier purchases on this Google account.',
  restoredFound: 'Your purchases are back.',
  terms:
    'Monthly and Yearly renew on their own until you cancel. Cancel any time in Google Play › Subscriptions; Premium stays until the end of the time paid for. Once never renews. Google Play refunds within 48 hours of buying, on request.',
  youHave: 'You have Premium. Thank you.',
  active: 'Active',
  paymentProblem: 'Payment problem',
  plan: 'Plan',
  renews: 'Renews',
  ends: 'Ends',
  kinds: { monthly: 'Monthly', yearly: 'Yearly', lifetime: 'Yours to keep', grand_patron: 'Included with Grand Patron', account: 'On your account' },
  billingIssue: "Google Play couldn't take the last payment. Fix it in Google Play to keep Premium.",
  alreadySubscribed: 'You already subscribe. To switch to Once, buy it, then cancel the subscription in Google Play so it stops renewing.',
  pending: 'Google Play is waiting for the payment to clear. Premium starts as soon as it does.',
  thanks: 'Thank you. Premium is on.',
  unavailable: (app) => `Premium is sold through Google Play. Install ${app} from Google Play to get it.`,
  tryAgain: 'Try again',
  soon: 'Coming in the next update',
  supportTitle: 'Support Heart Apps',
  supportWhy: 'I make Heart Apps on my own, free and without ads. If one is part of your day, a badge is a way to say thanks.',
  supportPlain: (app) => `Support adds a badge. It doesn't unlock features. Grand Patron includes ${app} Premium.`,
  levels: {
    supporter: { name: 'Supporter', line: 'This tag beside your name' },
    patron: { name: 'Patron', line: 'This tag beside your name, in colour' },
    grand_patron: { name: 'Grand Patron', line: 'This tag beside your name, and Premium for good' },
  },
  chaiName: 'Buy Inigo a chai',
  chaiLine: 'A small thank-you. Give one any time.',
  chais: (n) => (n === 1 ? '1 chai' : `${n} chais`),
  yours: 'Yours',
  buy: (p) => p,
  yourBadge: 'Your badge',
  showBadge: 'Show my badge',
  showBadgeHint: 'Off hides it everywhere. Your support still counts.',
  badgeShows: 'Where it shows',
  supportUnavailable: (app) => `Support is through Google Play. Install ${app} from Google Play to give it.`,
};
