import { readSteps } from '@/lib/chain';
import { readRules } from '@/lib/smart';
import type { Folder, Prompt } from '@/store/types';

// Database rows (snake_case, see supabase/schema.sql) <-> app records (camelCase).

export type FolderRow = {
  user_id: string;
  id: string;
  name: string;
  color: string;
  created_at: number;
  modified_at: number;
  deleted_at: number | null;
  /** Premium columns (supabase/premium-extras.sql): sent only when set, so sync works before they exist. */
  rules?: unknown;
  parent_id?: string | null;
  server_updated_at?: string;
};

export type PromptRow = {
  user_id: string;
  id: string;
  title: string;
  body: string;
  folder_id: string | null;
  tags: string[];
  pinned: boolean;
  images: string[];
  copy_count: number;
  created_at: number;
  updated_at: number;
  last_copied_at: number | null;
  modified_at: number;
  deleted_at: number | null;
  /** Premium column (supabase/premium-extras.sql): sent only when set, so sync works before it exists. */
  steps?: unknown;
  server_updated_at?: string;
};

// bigint columns can come back as strings, so coerce.
const num = (v: unknown) => Number(v);
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export const folderToRow = (f: Folder, userId: string): FolderRow => ({
  user_id: userId,
  id: f.id,
  name: f.name,
  color: f.color,
  created_at: f.createdAt,
  modified_at: f.modifiedAt,
  deleted_at: f.deletedAt,
  ...(f.rules ? { rules: f.rules } : {}),
  ...(f.parentId !== undefined ? { parent_id: f.parentId } : {}),
});

export function rowToFolder(r: FolderRow): Folder {
  const f: Folder = {
    id: r.id,
    name: r.name,
    color: r.color,
    createdAt: num(r.created_at),
    modifiedAt: num(r.modified_at),
    deletedAt: numOrNull(r.deleted_at),
  };
  const rules = r.rules ? readRules(r.rules) : undefined;
  if (rules) f.rules = rules;
  if (typeof r.parent_id === 'string' || (r.parent_id === null && 'parent_id' in r)) f.parentId = r.parent_id;
  return f;
}

export const promptToRow = (p: Prompt, userId: string): PromptRow => ({
  user_id: userId,
  id: p.id,
  title: p.title,
  body: p.body,
  folder_id: p.folderId,
  tags: p.tags,
  pinned: p.pinned,
  images: p.images,
  copy_count: p.copyCount,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
  last_copied_at: p.lastCopiedAt,
  modified_at: p.modifiedAt,
  deleted_at: p.deletedAt,
  ...(p.steps !== undefined ? { steps: p.steps } : {}),
});

export const rowToPrompt = (r: PromptRow): Prompt => ({
  ...(r.steps != null ? { steps: readSteps(r.steps) } : {}),
  id: r.id,
  title: r.title,
  body: r.body,
  folderId: r.folder_id,
  tags: r.tags ?? [],
  pinned: r.pinned,
  images: r.images ?? [],
  copyCount: num(r.copy_count),
  createdAt: num(r.created_at),
  updatedAt: num(r.updated_at),
  lastCopiedAt: numOrNull(r.last_copied_at),
  modifiedAt: num(r.modified_at),
  deletedAt: numOrNull(r.deleted_at),
});
