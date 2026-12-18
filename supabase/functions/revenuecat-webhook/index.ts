// Prompt Heart (copied from Watch Heart, where it is tested): RevenueCat's webhook. Writes Premium, the badge level and the chai count into public.entitlements
// (supabase/premium.sql) for the account a purchase belongs to. Set up: supabase/SETUP.md, "Premium".
//
// It trusts nothing in the event beyond which accounts it is about: for each one it asks RevenueCat for the
// account's current state and writes that whole answer. So events arriving twice, late or out of order are harmless.
//
// Secrets (Inigo sets them; never printed or committed):
//   REVENUECAT_WEBHOOK_AUTH  the Authorization header value typed into RevenueCat's webhook settings
//   REVENUECAT_SECRET_KEY    RevenueCat's secret API key (v1) for this project, used only to read subscribers
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Deploy with JWT verification off: RevenueCat can't send a Supabase token; the Authorization check stands in.
import { createClient } from 'npm:@supabase/supabase-js@2';

const AUTH = Deno.env.get('REVENUECAT_WEBHOOK_AUTH') ?? '';
const RC_KEY = Deno.env.get('REVENUECAT_SECRET_KEY') ?? '';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Account ids are Supabase user ids. Anonymous RevenueCat ids ($RCAnonymousID:...) have no account to write to.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LEVELS = ['grand_patron', 'patron', 'supporter'] as const;
const CHAI = 'chai';

type Entitlement = { expires_date: string | null; grace_period_expires_date?: string | null };
type Subscriber = { entitlements?: Record<string, Entitlement>; non_subscriptions?: Record<string, unknown[]> };

/** When an entitlement ends (null = never), or undefined when it isn't there at all. */
function endOf(e: Entitlement | undefined): number | null | undefined {
  if (!e) return undefined;
  if (e.expires_date === null) return null;
  const ends = [e.expires_date, e.grace_period_expires_date].filter((d): d is string => !!d).map((d) => Date.parse(d));
  return Math.max(...ends);
}

const active = (end: number | null | undefined, now: number) => end === null || (typeof end === 'number' && end > now);

async function refresh(userId: string): Promise<void> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${RC_KEY}`, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`RevenueCat answered ${res.status}`);
  const { subscriber } = (await res.json()) as { subscriber: Subscriber };
  const ents = subscriber.entitlements ?? {};
  const now = Date.now();

  const premiumEnd = endOf(ents.premium);
  const premium = active(premiumEnd, now);
  const patron = LEVELS.find((l) => active(endOf(ents[l]), now)) ?? null;
  const chais = Array.isArray(subscriber.non_subscriptions?.[CHAI]) ? subscriber.non_subscriptions![CHAI].length : 0;

  const { error } = await admin.from('entitlements').upsert(
    {
      user_id: userId,
      premium,
      premium_until: premium && typeof premiumEnd === 'number' ? new Date(premiumEnd).toISOString() : null,
      patron,
      chais,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  // An id that isn't (or is no longer) an account here fails the foreign key: nothing to write.
  if (error && error.code !== '23503') throw new Error(error.message);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!AUTH || !RC_KEY) return new Response('Not set up', { status: 503 });
  if (req.headers.get('authorization') !== AUTH) return new Response('Unauthorized', { status: 401 });

  let event: Record<string, unknown>;
  try {
    event = ((await req.json()) as { event?: Record<string, unknown> }).event ?? {};
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  const ids = new Set<string>();
  for (const key of ['app_user_id', 'original_app_user_id', 'aliases', 'transferred_from', 'transferred_to']) {
    const v = event[key];
    for (const id of Array.isArray(v) ? v : [v]) if (typeof id === 'string' && UUID.test(id)) ids.add(id);
  }

  try {
    for (const id of ids) await refresh(id);
  } catch (e) {
    // A 500 makes RevenueCat try again later (it retries with backoff).
    console.error('revenuecat-webhook', e instanceof Error ? e.message : e);
    return new Response('Try again', { status: 500 });
  }
  return new Response('OK');
});
