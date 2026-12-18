// Share as a link (Premium): a prompt or a category as a read-only page (supabase/share-links.sql). The page shows a
// copy of the prompts as they were when shared; "Update the page" writes a fresh copy.
import type { SupabaseClient } from '@supabase/supabase-js';

import { chainSteps } from '@/lib/chain';
import type { Prompt } from '@/store/types';

/** The page lives on the Prompt Heart site; the code is after the #, so it never reaches a server's logs. */
export const LINK_PAGE = 'https://heartapps.github.io/prompt-heart/p/';
export const linkUrl = (code: string) => `${LINK_PAGE}#${code}`;
/** Shown in the sheet without the https://. */
export const linkLabel = (code: string) => linkUrl(code).replace(/^https:\/\//, '');

export type SharedPrompt = { title: string; body: string; tags: string[]; steps?: { title: string; body: string }[] };
export type LinkKind = 'prompt' | 'folder';
export type MyLink = { code: string; kind: LinkKind; sourceId: string; title: string; count: number; author: string | null; isOn: boolean; hidden: boolean; updatedAt: string };
export type SharedPage = { kind: LinkKind; title: string; prompts: SharedPrompt[]; author: string | null; updatedAt: string };

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

/** Eight letters and digits that can't be misread (no l, o, 0 or 1). */
export function newCode(random: (n: number) => Uint8Array = randomBytes): string {
  const bytes = random(8);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') return crypto.getRandomValues(out);
  for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
}

/** What goes on the page: the words only. No images, copy counts or dates; a chain keeps its steps. */
export function snapshot(prompts: Prompt[]): SharedPrompt[] {
  return prompts.slice(0, 200).map((p) => {
    const steps = chainSteps(p);
    const shared: SharedPrompt = { title: p.title.trim() || 'Untitled', body: p.body, tags: p.tags };
    if (steps) shared.steps = steps.map((s) => ({ title: s.title, body: s.body }));
    return shared;
  });
}

/** Reads a page from the server; anything unexpected is left out. */
export function readPage(row: unknown): SharedPage | null {
  if (typeof row !== 'object' || row === null) return null;
  const r = row as Record<string, unknown>;
  if ((r.kind !== 'prompt' && r.kind !== 'folder') || typeof r.title !== 'string' || !Array.isArray(r.prompts)) return null;
  const prompts = r.prompts
    .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null && typeof p.title === 'string' && typeof p.body === 'string')
    .map((p) => {
      const shared: SharedPrompt = {
        title: p.title as string,
        body: p.body as string,
        tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string').slice(0, 20) : [],
      };
      if (Array.isArray(p.steps)) {
        const steps = p.steps
          .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null && typeof s.title === 'string' && typeof s.body === 'string')
          .map((s) => ({ title: s.title as string, body: s.body as string }));
        if (steps.length) shared.steps = steps;
      }
      return shared;
    });
  if (!prompts.length) return null;
  return { kind: r.kind, title: r.title, prompts, author: typeof r.author === 'string' && r.author.trim() ? r.author : null, updatedAt: String(r.updated_at ?? '') };
}

/** Pulls a share code out of whatever was pasted or opened: a page address, an app link, or the code alone. */
export function codeFrom(text: string): string | null {
  const m = text.trim().toLowerCase().match(/(?:#|\/link\/|^)([a-z0-9]{8})(?:$|[/?#\s])/);
  return m ? m[1] : null;
}

type Row = { code: string; kind: LinkKind; source_id: string; title: string; prompts: unknown[]; author: string | null; is_on: boolean; hidden: boolean; updated_at: string };
const toMine = (r: Row): MyLink => ({
  code: r.code,
  kind: r.kind,
  sourceId: r.source_id,
  title: r.title,
  count: Array.isArray(r.prompts) ? r.prompts.length : 0,
  author: r.author,
  isOn: r.is_on,
  hidden: r.hidden,
  updatedAt: r.updated_at,
});

export async function findLink(client: SupabaseClient, kind: LinkKind, sourceId: string): Promise<MyLink | null> {
  const { data, error } = await client
    .from('shared_links')
    .select('code, kind, source_id, title, prompts, author, is_on, hidden, updated_at')
    .eq('kind', kind)
    .eq('source_id', sourceId)
    .maybeSingle();
  if (error) throw error;
  return data ? toMine(data as Row) : null;
}

export async function makeLink(client: SupabaseClient, kind: LinkKind, sourceId: string, title: string, prompts: Prompt[], author: string | null): Promise<MyLink> {
  // A code already taken (one in about three trillion) just tries again.
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = { code: newCode(), kind, source_id: sourceId, title: title.slice(0, 200) || 'Prompts', prompts: snapshot(prompts), author, is_on: true };
    const { data, error } = await client.from('shared_links').insert(row).select('code, kind, source_id, title, prompts, author, is_on, hidden, updated_at').single();
    if (!error) return toMine(data as Row);
    if (error.code !== '23505' || !String(error.message).includes('pkey')) throw error;
  }
  throw new Error('Could not make a link');
}

export async function updateLink(client: SupabaseClient, code: string, patch: { title?: string; prompts?: Prompt[]; author?: string | null; isOn?: boolean }): Promise<MyLink> {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title.slice(0, 200) || 'Prompts';
  if (patch.prompts !== undefined) row.prompts = snapshot(patch.prompts);
  if (patch.author !== undefined) row.author = patch.author;
  if (patch.isOn !== undefined) row.is_on = patch.isOn;
  const { data, error } = await client.from('shared_links').update(row).eq('code', code).select('code, kind, source_id, title, prompts, author, is_on, hidden, updated_at').single();
  if (error) throw error;
  return toMine(data as Row);
}

export async function deleteLink(client: SupabaseClient, code: string) {
  const { error } = await client.from('shared_links').delete().eq('code', code);
  if (error) throw error;
}

/** A shared page, as anyone opening the link sees it; null when it's off, taken down or never existed. */
export async function fetchPage(client: SupabaseClient, code: string): Promise<SharedPage | null> {
  const { data, error } = await client.rpc('get_shared_link', { p_code: code });
  if (error) throw error;
  return readPage(Array.isArray(data) ? data[0] : data);
}
