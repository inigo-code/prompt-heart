-- Prompt Heart Premium extras: columns for smart categories, categories inside categories, and prompt chains.
-- Run once in the Supabase SQL editor (project qhwavloktmgbywcjcxpr), after premium.sql. Safe to run again.
--
-- The app only sends these fields when they're set, so sync keeps working before this runs; but a Premium user who
-- makes a smart category or a chain before it runs gets a sync error until it does. Run it before the build ships.
-- Older app copies don't send them at all: an upsert from one leaves them as they are, and the app treats a chain
-- whose text was changed elsewhere as one ordinary prompt (src/lib/chain.ts), so nothing is lost either way.

-- Smart categories (Premium): the rules, read as one sentence. Null on an ordinary category.
alter table public.folders add column if not exists rules jsonb;
-- The category this one sits inside, one level deep. Null at the top. Not a foreign key: categories sync one by one
-- and soft-delete, so a parent can arrive after its child or be gone, and the app puts an orphan back at the top.
alter table public.folders add column if not exists parent_id text;
-- Prompt chains (Premium): the steps. The body always holds the steps joined, for phones without chains.
alter table public.prompts add column if not exists steps jsonb;

-- Keep them small: a chain has at most 12 steps, and rules are a handful of short lists.
alter table public.folders drop constraint if exists folders_rules_size;
alter table public.folders add constraint folders_rules_size check (rules is null or pg_column_size(rules) < 8192);
alter table public.prompts drop constraint if exists prompts_steps_size;
alter table public.prompts add constraint prompts_steps_size check (steps is null or (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 12));
