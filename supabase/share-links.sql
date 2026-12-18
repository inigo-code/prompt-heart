-- Prompt Heart Premium: Share as a link. A prompt or a whole category as a read-only page that anyone with the link can
-- read, copy, or save into their own Prompt Heart; the owner can switch it off at any time, and readers can report it.
-- Paste into Supabase Dashboard -> SQL Editor -> New query, then Run (project qhwavloktmgbywcjcxpr), after
-- premium.sql. Safe to run more than once.
--
-- How it works:
--   * The app makes the link: it writes a copy of the prompt(s) as they are now (not a live view of the account), so
--     the page shows only what was shared, and "Update the page" writes a fresh copy.
--   * Only Premium accounts can make or refresh a link (the insert and update policies check entitlements). Switching
--     one off or deleting it always works, Premium or not.
--   * The page reads a link through get_shared_link(), which returns it only while it is on and not taken down. No one
--     can list links, and a link's owner isn't shown unless they chose "Show my name".
--   * report_link() records a report. Three reports from different people take the page down until I look at it
--     (hidden = true; only the service role can change that).
--   * Deleting the account deletes its links and their reports (on delete cascade).

create table if not exists public.shared_links (
  code text primary key check (code ~ '^[a-z0-9]{8}$'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('prompt', 'folder')),
  -- The prompt or category it was made from, so the app finds the link again.
  source_id text not null check (char_length(source_id) <= 64),
  title text not null check (char_length(title) <= 200),
  -- [{ "title": ..., "body": ..., "tags": [...] }], at most 200 prompts.
  prompts jsonb not null check (jsonb_typeof(prompts) = 'array' and jsonb_array_length(prompts) between 1 and 200 and pg_column_size(prompts) < 400000),
  -- Shown on the page only when set ("Show my name").
  author text check (author is null or char_length(author) <= 60),
  is_on boolean not null default true,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, source_id)
);

alter table public.shared_links enable row level security;

create or replace function public.has_premium(uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.entitlements e
    where e.user_id = uid and e.premium and (e.premium_until is null or e.premium_until > now())
  );
$$;
revoke all on function public.has_premium(uuid) from public, anon;
grant execute on function public.has_premium(uuid) to authenticated;

drop policy if exists "read own links" on public.shared_links;
create policy "read own links" on public.shared_links
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "make links with premium" on public.shared_links;
create policy "make links with premium" on public.shared_links
  for insert to authenticated with check ((select auth.uid()) = user_id and public.has_premium((select auth.uid())));
-- Refreshing needs Premium; switching a link off doesn't (the app sends only is_on for that, see the trigger below).
drop policy if exists "change own links" on public.shared_links;
create policy "change own links" on public.shared_links
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own links" on public.shared_links;
create policy "delete own links" on public.shared_links
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Owners change only what they may: the code, owner, kind, source and "taken down" stay as they are; new content
-- (or switching a link back on) needs Premium.
revoke insert, update on public.shared_links from anon, authenticated;
grant select, delete on public.shared_links to authenticated;
grant insert (code, kind, source_id, title, prompts, author, is_on) on public.shared_links to authenticated;
grant update (title, prompts, author, is_on) on public.shared_links to authenticated;

create or replace function public.shared_links_guard()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if (new.title, new.prompts, new.author) is distinct from (old.title, old.prompts, old.author)
       or (new.is_on and not old.is_on) then
      if auth.role() = 'authenticated' and not public.has_premium(auth.uid()) then
        raise exception 'Premium is needed to change a shared page';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists shared_links_guard on public.shared_links;
create trigger shared_links_guard before insert or update on public.shared_links
  for each row execute function public.shared_links_guard();

-- What the page reads. Works for anyone with the code, signed in or not.
create or replace function public.get_shared_link(p_code text)
returns table (kind text, title text, prompts jsonb, author text, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select l.kind, l.title, l.prompts, l.author, l.updated_at
  from public.shared_links l
  where l.code = lower(p_code) and l.is_on and not l.hidden;
$$;
revoke all on function public.get_shared_link(text) from public;
grant execute on function public.get_shared_link(text) to anon, authenticated;

create table if not exists public.link_reports (
  id bigint generated always as identity primary key,
  code text not null references public.shared_links (code) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  -- Who reported, when signed in; otherwise a hash of the reader's address, so one person counts once.
  reporter text not null,
  created_at timestamptz not null default now(),
  unique (code, reporter)
);
alter table public.link_reports enable row level security;
revoke all on public.link_reports from anon, authenticated;

create or replace function public.report_link(p_code text, p_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  who text;
  headers json;
begin
  if not exists (select 1 from public.shared_links where code = lower(p_code)) then
    return;
  end if;
  headers := current_setting('request.headers', true)::json;
  who := coalesce(
    auth.uid()::text,
    'ip:' || md5(coalesce(split_part(headers ->> 'x-forwarded-for', ',', 1), 'unknown') || lower(p_code))
  );
  insert into public.link_reports (code, reason, reporter)
  values (lower(p_code), left(trim(p_reason), 500), who)
  on conflict (code, reporter) do nothing;
  if (select count(*) from public.link_reports where code = lower(p_code)) >= 3 then
    update public.shared_links set hidden = true where code = lower(p_code);
  end if;
end;
$$;
revoke all on function public.report_link(text, text) from public;
grant execute on function public.report_link(text, text) to anon, authenticated;
