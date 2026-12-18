// Smart categories and categories inside categories (Premium). Plain logic, tested on its own.
import { extractVariables } from '@/lib/templates';
import type { Folder, Prompt, SmartRules } from '@/store/types';

const DAY = 86_400_000;

export const isSmart = (f: Folder | undefined | null): boolean => !!f?.rules;

/** Categories a prompt can be filed in: smart ones fill themselves, so they never take a prompt. */
export const plainFolders = (folders: Folder[]) => folders.filter((f) => !f.rules);

/** Whether a prompt fits every rule given. `now` defaults to the clock (a list re-checks whenever it's worked out). */
export function fitsRules(p: Prompt, rules: SmartRules, now: number = Date.now(), folders: Folder[] = []): boolean {
  if (rules.folders?.length) {
    // A category's own sub-categories count as inside it.
    const ids = new Set(rules.folders);
    for (const f of folders) if (f.parentId && ids.has(f.parentId)) ids.add(f.id);
    if (!p.folderId || !ids.has(p.folderId)) return false;
  }
  if (rules.tags?.length && !rules.tags.some((t) => p.tags.includes(t))) return false;
  if (rules.minCopies && p.copyCount < rules.minCopies) return false;
  if (rules.copiedWithinDays && !(p.lastCopiedAt && now - p.lastCopiedAt <= rules.copiedWithinDays * DAY)) return false;
  if (rules.idleDays && p.lastCopiedAt && now - p.lastCopiedAt < rules.idleDays * DAY) return false;
  if (rules.hasBlanks && extractVariables(p.body).length === 0) return false;
  return true;
}

/** True when the rules say something: a smart category with none would hold every prompt. */
export const hasRules = (r: SmartRules) =>
  !!(r.folders?.length || r.tags?.length || r.minCopies || r.copiedWithinDays || r.idleDays || r.hasBlanks);

/** Drops empty rules, so what's saved and synced is only what was chosen. */
export function cleanRules(r: SmartRules): SmartRules {
  const out: SmartRules = {};
  if (r.folders?.length) out.folders = [...new Set(r.folders)];
  if (r.tags?.length) out.tags = [...new Set(r.tags)];
  if (r.minCopies && r.minCopies > 0) out.minCopies = Math.round(r.minCopies);
  if (r.copiedWithinDays && r.copiedWithinDays > 0) out.copiedWithinDays = Math.round(r.copiedWithinDays);
  if (r.idleDays && r.idleDays > 0) out.idleDays = Math.round(r.idleDays);
  if (r.hasBlanks) out.hasBlanks = true;
  return out;
}

/** Reads rules from storage or sync; anything unexpected is left out rather than trusted. */
export function readRules(v: unknown): SmartRules | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const r = v as Record<string, unknown>;
  const strings = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : undefined);
  const count = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
  return cleanRules({
    folders: strings(r.folders),
    tags: strings(r.tags),
    minCopies: count(r.minCopies),
    copiedWithinDays: count(r.copiedWithinDays),
    idleDays: count(r.idleDays),
    hasBlanks: r.hasBlanks === true,
  });
}

const or = (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`);
export const timesLabel = (n: number) => (n === 1 ? 'at least once' : `${n} or more times`);
export const daysLabel = (n: number) => (n === 1 ? 'day' : n === 7 ? 'week' : n === 30 ? 'month' : n === 365 ? 'year' : `${n} days`);

/** The rules as one sentence, as the category's subtitle: "In Work or Writing, copied 3 or more times in the last month". */
export function describeRules(r: SmartRules, folders: Folder[]): string {
  const name = (id: string) => folders.find((f) => f.id === id)?.name ?? 'a deleted category';
  const parts: string[] = [];
  if (r.folders?.length) parts.push(`in ${or(r.folders.map(name))}`);
  if (r.tags?.length) parts.push(`tagged ${or(r.tags.map((t) => `#${t}`))}`);
  if (r.minCopies) parts.push(`copied ${timesLabel(r.minCopies)}`);
  if (r.copiedWithinDays) parts.push(`${r.minCopies ? '' : 'copied '}in the last ${daysLabel(r.copiedWithinDays)}`);
  if (r.idleDays) parts.push(`not copied for a ${daysLabel(r.idleDays)}`.replace('a 1 days', 'a day').replace(/a (\d+ days)/, '$1'));
  if (r.hasBlanks) parts.push('with blanks to fill');
  const text = parts.join(', ').replace(', in the last', ' in the last');
  return text ? text[0].toUpperCase() + text.slice(1) : 'No rules yet';
}

/** The ids a category filter covers: the category, and the ones inside it. */
export function withChildren(folders: Folder[], id: string): Set<string> {
  const ids = new Set([id]);
  for (const f of folders) if (f.parentId === id) ids.add(f.id);
  return ids;
}

/** The parent a category really sits in: one that still exists, is plain, and sits at the top itself. */
export function parentOf(f: Folder, folders: Folder[]): Folder | undefined {
  if (!f.parentId || f.rules) return undefined;
  const parent = folders.find((x) => x.id === f.parentId);
  return parent && !parent.rules && !parent.parentId && parent.id !== f.id ? parent : undefined;
}

/** Categories in list order: each top-level one followed by those inside it. */
export function nested(folders: Folder[]): { folder: Folder; depth: 0 | 1 }[] {
  const out: { folder: Folder; depth: 0 | 1 }[] = [];
  const children = new Map<string, Folder[]>();
  const top: Folder[] = [];
  for (const f of folders) {
    const parent = parentOf(f, folders);
    if (parent) children.set(parent.id, [...(children.get(parent.id) ?? []), f]);
    else top.push(f);
  }
  for (const f of top) {
    out.push({ folder: f, depth: 0 });
    for (const c of children.get(f.id) ?? []) out.push({ folder: c, depth: 1 });
  }
  return out;
}

/** Where a category can be put: at the top, or inside a plain top-level category that isn't itself. */
export function parentChoices(f: Folder, folders: Folder[]): Folder[] {
  if (f.rules || folders.some((x) => parentOf(x, folders)?.id === f.id)) return [];
  return folders.filter((x) => x.id !== f.id && !x.rules && !parentOf(x, folders));
}
