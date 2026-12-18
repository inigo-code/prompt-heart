/*
 * Heart Apps Premium: the shared core. MASTER COPY in Tools\expo\premium\ - change it there and run
 * `python Tools\expo\sync_premium.py`; never edit an app's copy in src/lib/premium/.
 *
 * What it does (Premium plan.md, section 6):
 * - Starts RevenueCat (react-native-purchases) in the Play build only. Every other build sees Premium as unavailable.
 * - Reads the entitlements: `premium`, and the patron badges `supporter`, `patron`, `grand_patron`.
 * - Keeps the last answer on the phone, so Premium works offline (a subscription lapses offline 3 days after its
 *   paid period, which covers Play's renewal delay).
 * - Refreshes when the app comes back to the front, and whenever RevenueCat pushes a change.
 * - Buys, restores, and opens Play's subscription page. It never cancels anything itself.
 * - Merges what the app's own server says (apps with accounts), so a second phone or a fresh install shows Premium
 *   and the badge as soon as the account syncs.
 * - The once-a-week limit on Premium reminders, never on the first day.
 *
 * No tracking: diagnostics and device-identifier collection are off. RevenueCat gets an anonymous id (or the account
 * id in apps with accounts) and purchase records, nothing from the diary or journal.
 */
import { AppState, Linking } from 'react-native';
import type { NativeEventSubscription } from 'react-native';
import Purchases, { LOG_LEVEL, PERIOD_UNIT, PRODUCT_CATEGORY, PURCHASES_ERROR_CODE } from 'react-native-purchases';
import type { CustomerInfo, PurchasesError, PurchasesPackage, PurchasesStoreProduct } from 'react-native-purchases';

/** The ids set up in Play Console and RevenueCat (Premium set-up.md, Part B). The same in every app. */
export const ENTITLEMENT = { premium: 'premium', supporter: 'supporter', patron: 'patron', grandPatron: 'grand_patron' } as const;
export const PRODUCT = {
  /** The subscription; its base plans are `monthly` and `yearly`. RevenueCat names them `premium:monthly`. */
  subscription: 'premium',
  lifetime: 'premium_lifetime',
  supporter: 'patron_supporter',
  patron: 'patron_patron',
  grandPatron: 'patron_grand',
  /** The repeatable tip. Set up in RevenueCat as a consumable. */
  chai: 'chai',
} as const;

export type PatronLevel = 'supporter' | 'patron' | 'grand_patron';
const PATRON_ORDER: PatronLevel[] = ['supporter', 'patron', 'grand_patron'];

/** Where Premium came from, for the "You have Premium" line. */
export type PremiumKind = 'monthly' | 'yearly' | 'lifetime' | 'grand_patron' | 'account';

/** Any async key-value store: AsyncStorage (Prompt Heart) and expo-sqlite/kv-store's Storage (the others) both fit. */
export type KeyValueStore = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

export type PremiumConfig = {
  /** RevenueCat's public Android key (`goog_...`), from an EXPO_PUBLIC_ variable. Missing means unavailable. */
  apiKey: string | undefined;
  /** True only in the Play build: `Updates.channel === 'production'`. */
  isPlayBuild: boolean;
  /** The Android package, for Play's subscription page. */
  packageName: string;
  storage: KeyValueStore;
  /** The signed-in account id in apps with accounts; leave out for an anonymous id (Kural Heart). */
  userId?: string | null;
  /** Count chais on the profile. Only apps with accounts: Play can't restore a repeatable tip on an anonymous id. */
  countChais?: boolean;
  /** RevenueCat's debug log, for a development build. */
  debugLogs?: boolean;
};

/** What the app's own server says (the `entitlements` row), merged with RevenueCat's answer. */
export type ServerEntitlements = {
  premium: boolean;
  /** Ms since 1970; null with premium = no end. */
  premiumUntil: number | null;
  patron: PatronLevel | null;
  chais: number;
  /** The account's "Show my badge", so a second phone starts with the same choice. Left out: keep the phone's. */
  showBadge?: boolean;
};

export type PremiumState = {
  /** The cache has been read. Before that, everything reads as free (no flash of a paywall, no flash of Premium). */
  ready: boolean;
  /** Billing runs here: the Play build, with a key. When false the Premium screen says where to get it. */
  available: boolean;
  premium: boolean;
  premiumKind: PremiumKind | null;
  /** When the paid period ends (ms); null while premium = no end (one-time, Grand Patron). */
  premiumUntil: number | null;
  /** A subscription that renews; false once cancelled (Premium stays until premiumUntil). */
  willRenew: boolean;
  /** Play couldn't take the renewal payment; the screen asks them to fix it in Play. */
  billingIssue: boolean;
  patron: PatronLevel | null;
  chais: number;
  /** The patron's "Show my badge" switch. On by default. */
  showBadge: boolean;
  /** Last answer from RevenueCat (ms), or null if never. */
  checkedAt: number | null;
};

type StoreAnswer = Omit<PremiumState, 'ready' | 'available' | 'showBadge' | 'checkedAt'>;
type Saved = { v: 1; store: StoreAnswer | null; server: ServerEntitlements | null; showBadge: boolean; checkedAt: number | null; firstSeen: number; remindedAt: number | null };

const KEY = 'heartapps.premium.v1';
const DAY = 24 * 60 * 60 * 1000;
const OFFLINE_GRACE = 3 * DAY;
const REFRESH_GAP = 60 * 1000;

const FREE: StoreAnswer = { premium: false, premiumKind: null, premiumUntil: null, willRenew: false, billingIssue: false, patron: null, chais: 0 };

let config: PremiumConfig | null = null;
let saved: Saved = { v: 1, store: null, server: null, showBadge: true, checkedAt: null, firstSeen: Date.now(), remindedAt: null };
let state: PremiumState = { ...FREE, ready: false, available: false, showBadge: true, checkedAt: null };
let started = false;
let lastRefresh = 0;
let appState: NativeEventSubscription | null = null;
const listeners = new Set<() => void>();

// ---------------------------------------------------------------- the store, for useSyncExternalStore

export function getPremiumState(): PremiumState {
  return state;
}

export function subscribePremium(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function highest(a: PatronLevel | null, b: PatronLevel | null): PatronLevel | null {
  if (!a) return b;
  if (!b) return a;
  return PATRON_ORDER.indexOf(a) >= PATRON_ORDER.indexOf(b) ? a : b;
}

/** Still paid for at `now`, allowing the offline grace when the answer is old. */
function stillPaid(premium: boolean, until: number | null, now: number): boolean {
  return premium && (until === null || until + OFFLINE_GRACE > now);
}

function recompute(): void {
  const now = Date.now();
  const store = saved.store ?? FREE;
  const server = saved.server;
  const storePaid = stillPaid(store.premium, store.premiumUntil, now);
  const serverPaid = server ? stillPaid(server.premium, server.premiumUntil, now) : false;
  const premium = storePaid || serverPaid;
  const fromStore = storePaid && (!serverPaid || store.premiumUntil === null || (server?.premiumUntil ?? 0) <= store.premiumUntil);
  state = {
    ready: true,
    available: !!config && config.isPlayBuild && !!config.apiKey,
    premium,
    premiumKind: !premium ? null : fromStore ? store.premiumKind : 'account',
    premiumUntil: !premium ? null : fromStore ? store.premiumUntil : (server?.premiumUntil ?? null),
    willRenew: premium && fromStore && store.willRenew,
    billingIssue: store.billingIssue,
    patron: highest(store.patron, server?.patron ?? null),
    chais: Math.max(store.chais, server?.chais ?? 0),
    showBadge: saved.showBadge,
    checkedAt: saved.checkedAt,
  };
  listeners.forEach((l) => l());
}

async function persist(): Promise<void> {
  try {
    await config?.storage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // A full disk only costs the offline copy; the next refresh writes it again.
  }
}

// ---------------------------------------------------------------- reading RevenueCat's answer

function kindOf(productId: string, planId: string | null): PremiumKind {
  if (productId === PRODUCT.lifetime) return 'lifetime';
  if (productId === PRODUCT.grandPatron) return 'grand_patron';
  const plan = planId ?? productId.split(':')[1] ?? '';
  return plan === 'yearly' ? 'yearly' : 'monthly';
}

function fromCustomerInfo(info: CustomerInfo): StoreAnswer {
  const active = info.entitlements.active;
  const p = active[ENTITLEMENT.premium];
  let patron: PatronLevel | null = null;
  if (active[ENTITLEMENT.supporter]) patron = 'supporter';
  if (active[ENTITLEMENT.patron]) patron = 'patron';
  if (active[ENTITLEMENT.grandPatron]) patron = 'grand_patron';
  const chais = config?.countChais ? info.nonSubscriptionTransactions.filter((t) => t.productIdentifier === PRODUCT.chai).length : 0;
  if (!p) return { ...FREE, patron, chais };
  return {
    premium: true,
    premiumKind: kindOf(p.productIdentifier, p.productPlanIdentifier),
    premiumUntil: p.expirationDateMillis,
    willRenew: p.willRenew,
    billingIssue: p.billingIssueDetectedAtMillis !== null,
    patron,
    chais,
  };
}

function apply(info: CustomerInfo): void {
  saved = { ...saved, store: fromCustomerInfo(info), checkedAt: Date.now() };
  recompute();
  void persist();
}

// ---------------------------------------------------------------- starting and stopping

/**
 * Call once from the root layout, before anything asks about Premium. Safe in every build: outside the Play build it
 * only reads the cache and the server's answer.
 */
export async function startPremium(c: PremiumConfig): Promise<void> {
  if (started) return;
  started = true;
  config = c;
  try {
    const raw = await c.storage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Saved;
      if (parsed?.v === 1) saved = parsed;
    }
  } catch {
    // An unreadable cache reads as free until the first refresh.
  }
  if (!saved.firstSeen) saved.firstSeen = Date.now();
  recompute();
  void persist();
  if (!state.available) return;

  try {
    Purchases.setLogLevel(c.debugLogs ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
    Purchases.configure({
      apiKey: c.apiKey!,
      appUserID: c.userId ?? null,
      diagnosticsEnabled: false,
      automaticDeviceIdentifierCollectionEnabled: false,
    });
    Purchases.addCustomerInfoUpdateListener(apply);
  } catch {
    // Without the native module (a build without it), behave like any non-Play build.
    state = { ...state, available: false };
    listeners.forEach((l) => l());
    return;
  }
  appState = AppState.addEventListener('change', (s) => {
    if (s === 'active') void refreshPremium();
  });
  await refreshPremium(true);
}

/** For tests and sign-out flows that rebuild the app's state. */
export function stopPremium(): void {
  appState?.remove();
  appState = null;
  if (state.available) {
    try {
      Purchases.removeCustomerInfoUpdateListener(apply);
    } catch {
      // Already gone.
    }
  }
  started = false;
}

/** Ask RevenueCat again. Quiet when offline: the cached answer stands. */
export async function refreshPremium(force = false): Promise<void> {
  if (!state.available) return;
  const now = Date.now();
  if (!force && now - lastRefresh < REFRESH_GAP) return;
  lastRefresh = now;
  try {
    apply(await Purchases.getCustomerInfo());
  } catch {
    // Offline or Play unavailable: keep the cache.
  }
}

/**
 * Apps with accounts: call on sign-in with the account id, and with null on sign-out. The purchase follows the
 * account, so a second phone gets Premium after signing in.
 */
export async function identifyPremium(userId: string | null): Promise<void> {
  if (config) config = { ...config, userId };
  if (!userId) {
    saved = { ...saved, server: null };
    recompute();
    void persist();
  }
  if (!state.available) return;
  try {
    if (userId) {
      const { customerInfo } = await Purchases.logIn(userId);
      apply(customerInfo);
    } else if (!(await Purchases.isAnonymous())) {
      apply(await Purchases.logOut());
    }
  } catch {
    // Offline: the next refresh catches up.
  }
}

/** Apps with accounts: what the `entitlements` row says, after each sync. Null clears it. */
export function setServerEntitlements(server: ServerEntitlements | null): void {
  saved = { ...saved, server, showBadge: server?.showBadge ?? saved.showBadge };
  recompute();
  void persist();
}

// ---------------------------------------------------------------- what's on sale

export type PremiumOption = {
  plan: 'monthly' | 'yearly' | 'lifetime';
  pkg: PurchasesPackage;
  /** Play's price, already in the buyer's currency ("₹399.00"). */
  price: string;
  /** Yearly only: the price a month ("₹33.25"). */
  perMonth: string | null;
  /** The free trial on offer to this person, in days; null when none (used already, or the one-time option). */
  trialDays: number | null;
  /** Yearly only: whole percent saved against twelve months of Monthly. */
  savePercent: number | null;
};

function trialDaysOf(pkg: PurchasesPackage): number | null {
  const free = pkg.product.defaultOption?.freePhase;
  if (!free) return null;
  const { unit, value } = free.billingPeriod;
  if (unit === PERIOD_UNIT.DAY) return value;
  if (unit === PERIOD_UNIT.WEEK) return value * 7;
  if (unit === PERIOD_UNIT.MONTH) return value * 30;
  if (unit === PERIOD_UNIT.YEAR) return value * 365;
  return null;
}

/** Monthly, yearly and one-time from the current offering, in that order. Empty when unavailable. */
export async function loadPremiumOptions(): Promise<PremiumOption[]> {
  if (!state.available) return [];
  const offerings = await Purchases.getOfferings();
  const offering = offerings.current ?? offerings.all.default ?? null;
  if (!offering) return [];
  const monthly = offering.monthly;
  const yearly = offering.annual;
  const lifetime = offering.lifetime;
  const out: PremiumOption[] = [];
  if (monthly) out.push({ plan: 'monthly', pkg: monthly, price: monthly.product.priceString, perMonth: null, trialDays: trialDaysOf(monthly), savePercent: null });
  if (yearly) {
    const save = monthly && monthly.product.price > 0 ? Math.floor((1 - yearly.product.price / (monthly.product.price * 12)) * 100) : null;
    out.push({ plan: 'yearly', pkg: yearly, price: yearly.product.priceString, perMonth: yearly.product.pricePerMonthString, trialDays: trialDaysOf(yearly), savePercent: save && save > 0 ? save : null });
  }
  if (lifetime) out.push({ plan: 'lifetime', pkg: lifetime, price: lifetime.product.priceString, perMonth: null, trialDays: null, savePercent: null });
  return out;
}

export type SupportProduct = { id: string; level: PatronLevel | 'chai'; product: PurchasesStoreProduct; price: string };

/** The three badge levels and the chai, in that order. Empty when unavailable. */
export async function loadSupportProducts(): Promise<SupportProduct[]> {
  if (!state.available) return [];
  const ids = [PRODUCT.supporter, PRODUCT.patron, PRODUCT.grandPatron, PRODUCT.chai];
  const levels: (PatronLevel | 'chai')[] = ['supporter', 'patron', 'grand_patron', 'chai'];
  const products = await Purchases.getProducts(ids, PRODUCT_CATEGORY.NON_SUBSCRIPTION);
  const out: SupportProduct[] = [];
  ids.forEach((id, i) => {
    const product = products.find((p) => p.identifier === id);
    if (product) out.push({ id, level: levels[i], product, price: product.priceString });
  });
  return out;
}

// ---------------------------------------------------------------- buying

export type BuyResult =
  | { kind: 'done' }
  | { kind: 'cancelled' }
  /** UPI and some cards clear later; Premium starts when Play confirms. */
  | { kind: 'pending' }
  | { kind: 'error'; message: string };

function resultOfError(e: unknown): BuyResult {
  const err = e as Partial<PurchasesError>;
  if (err?.userCancelled || err?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return { kind: 'cancelled' };
  switch (err?.code) {
    case PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR:
      return { kind: 'pending' };
    case PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR:
      void refreshPremium(true);
      return { kind: 'done' };
    case PURCHASES_ERROR_CODE.NETWORK_ERROR:
    case PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR:
      return { kind: 'error', message: "Couldn't reach Google Play. Check the connection and try again." };
    case PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR:
      return { kind: 'error', message: 'Google Play had a problem. Nothing was charged. Try again in a minute.' };
    case PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR:
      return { kind: 'error', message: "This phone's Google account can't make purchases. Check Google Play's payment settings." };
    case PURCHASES_ERROR_CODE.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR:
      return { kind: 'error', message: "This isn't on sale in your country yet." };
    default:
      return { kind: 'error', message: "The purchase didn't go through. Nothing was charged." };
  }
}

export async function buyPremium(option: PremiumOption): Promise<BuyResult> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(option.pkg);
    apply(customerInfo);
    return { kind: 'done' };
  } catch (e) {
    return resultOfError(e);
  }
}

export async function buySupport(item: SupportProduct): Promise<BuyResult> {
  try {
    const { customerInfo } = await Purchases.purchaseStoreProduct(item.product);
    apply(customerInfo);
    return { kind: 'done' };
  } catch (e) {
    return resultOfError(e);
  }
}

/** Finds the Google account's earlier purchases (a reinstall, a new phone). */
export async function restorePremium(): Promise<{ found: boolean } | { error: string }> {
  if (!state.available) return { found: state.premium || !!state.patron };
  try {
    apply(await Purchases.restorePurchases());
    return { found: state.premium || !!state.patron };
  } catch (e) {
    const r = resultOfError(e);
    return { error: r.kind === 'error' ? r.message : "Couldn't check Google Play. Try again." };
  }
}

/** Play's own subscription page for this app: change plan, fix payment, cancel. */
export async function openManageSubscription(): Promise<void> {
  const pkg = config?.packageName ?? '';
  await Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${PRODUCT.subscription}&package=${pkg}`);
}

// ---------------------------------------------------------------- the badge switch and the reminder limit

export function setShowBadge(show: boolean): void {
  saved = { ...saved, showBadge: show };
  recompute();
  void persist();
}

/**
 * May the app show a Premium reminder now? Never to someone with Premium, never on the first day, and at most once a
 * week. Tapping a Premium mark the person chose to tap is not a reminder and needs no check.
 */
export function mayRemindPremium(now = Date.now()): boolean {
  if (!state.ready || state.premium) return false;
  if (now - saved.firstSeen < DAY) return false;
  return saved.remindedAt === null || now - saved.remindedAt >= 7 * DAY;
}

/** Call when a reminder was actually shown. */
export function noteRemindedPremium(now = Date.now()): void {
  saved = { ...saved, remindedAt: now };
  void persist();
}
