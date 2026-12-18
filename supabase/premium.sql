-- Prompt Heart: Premium and patron badges on the account (the same as Watch Heart's, without friends).
-- Paste into Supabase Dashboard -> SQL Editor -> New query, then Run. Safe to run more than once.
--
-- How it works:
--   * The RevenueCat webhook (supabase/functions/revenuecat-webhook) writes each account's row whenever something is
--     bought, renewed, cancelled, refunded or moved between accounts. It asks RevenueCat for the account's current
--     state each time, so the row is always the whole answer.
--   * Only that function writes Premium, the badge level and the chai count (service role; no write policies). Each
--     person can read their own row, so Premium unlocks on a second phone after signing in.
--   * "Show my badge" is the one thing a person sets themselves, through set_show_badge().
--   * Deleting the account deletes the row (on delete cascade). It doesn't cancel a Play subscription.

create table if not exists public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  premium boolean not null default false,
  -- When a subscription's paid time (or grace period) ends; null with premium = the one-time purchase or Grand Patron.
  premium_until timestamptz,
  patron text check (patron in ('supporter', 'patron', 'grand_patron')),
  chais integer not null default 0 check (chais >= 0),
  show_badge boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.entitlements enable row level security;
drop policy if exists "read own entitlements" on public.entitlements;
create policy "read own entitlements" on public.entitlements
  for select to authenticated
  using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.entitlements from anon, authenticated;

create or replace function public.set_show_badge(shown boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  insert into public.entitlements (user_id, show_badge) values (auth.uid(), shown)
  on conflict (user_id) do update set show_badge = excluded.show_badge, updated_at = now();
end;
$$;
revoke all on function public.set_show_badge(boolean) from public, anon;
grant execute on function public.set_show_badge(boolean) to authenticated;
