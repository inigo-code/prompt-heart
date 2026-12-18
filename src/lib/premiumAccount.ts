// Premium on the account (supabase/premium.sql): what the RevenueCat webhook wrote for you, and your "Show my badge"
// switch. Only Supabase here, no billing SDK.
import type { SupabaseClient } from '@supabase/supabase-js';

import type { PatronLevel, ServerEntitlements } from '@/lib/premium/premium';

type Row = { premium: boolean; premium_until: string | null; patron: PatronLevel | null; chais: number; show_badge: boolean };

/** Your own row; null when there is none (nothing bought); undefined when it can't be read right now (offline). */
export async function fetchMyEntitlements(client: SupabaseClient, userId: string): Promise<ServerEntitlements | null | undefined> {
  const { data, error } = await client
    .from('entitlements')
    .select('premium, premium_until, patron, chais, show_badge')
    .eq('user_id', userId)
    .maybeSingle<Row>();
  if (error) return undefined;
  if (!data) return null;
  return {
    premium: data.premium,
    premiumUntil: data.premium_until ? Date.parse(data.premium_until) : null,
    patron: data.patron,
    chais: data.chais,
    showBadge: data.show_badge,
  };
}

/** Saves "Show my badge" to the account, so a second phone follows it. Quiet when offline. */
export async function saveShowBadge(client: SupabaseClient, show: boolean): Promise<void> {
  await client.rpc('set_show_badge', { shown: show });
}
