import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { errorText, shownError } from '@/lib/errors';
import { CLOUD_IMAGE_LIMIT, IMAGE_BUCKET, deleteRemoteImages, downloadMissingImages, imagesSupported, listRemoteImages, uploadImage } from '@/lib/images';
import { usePromptStore } from '@/store/PromptStore';
import type { SyncStoreApi } from '@/store/PromptStore';
import { promptVersion } from '@/store/merge';
import { AUTO_SYNC_COOLDOWN_MS, createAutoSync } from './autoSync';
import { folderToRow, promptToRow, rowToFolder, rowToPrompt } from './rows';
import type { FolderRow, PromptRow } from './rows';
import { supabase } from './supabase';

const PAGE = 1000;
const LOCAL_DEBOUNCE_MS = 1500;
const RETRY_MS = 30_000;
// Pull a little before the last cursor: rows committed by slower transactions can carry slightly
// older server timestamps. Merging is idempotent, so re-reading a few rows is harmless.
const PULL_OVERLAP_MS = 10_000;

/** `waiting`: synced before, but local changes are queued for the next sync (see `nextSyncAt`). */
export type SyncStatus = 'unconfigured' | 'signed-out' | 'idle' | 'syncing' | 'waiting' | 'synced' | 'error';

export type SyncProgress = { label: string; done: number; total: number };
/** Cloud images: how many are used, the limit, how many wait for room, and how many failed and will try again next sync. */
export type ImageUsage = { used: number; limit: number; waiting: number; failed: number };

type SyncContext = {
  status: SyncStatus;
  error: string | null;
  lastSyncedAt: number | null;
  /** True once the saved sign-in has been looked for (at once when sync isn't set up), so `user` can be trusted. */
  authChecked: boolean;
  email: string | null;
  pendingCount: number;
  /** Changes queued for the next sync, not counting images held back by the cloud image limit. */
  unsentCount: number;
  /** When the next automatic sync is planned (ms timestamp), or null. */
  nextSyncAt: number | null;
  /** Bumps when images finish downloading, so thumbnails can re-check for their files. */
  imagesVersion: number;
  /** Resolves when the sync finishes (for pull-to-refresh). */
  syncNow: () => Promise<void>;
  /** Image transfer in progress, e.g. { label: "Uploading images", done: 2, total: 5 }. */
  progress: SyncProgress | null;
  /** Known after a sync; null before the first one (or when signed out). */
  imageUsage: ImageUsage | null;
  signIn: (email: string, password: string) => Promise<void>;
  /** Resolves to true when signed in straight away, false if Supabase wants the email confirmed first. */
  signUp: (email: string, password: string) => Promise<boolean>;
  /** Confirms a new account with the 6-digit code from the sign-up email (when "Confirm email" is on). */
  confirmSignUp: (email: string, code: string) => Promise<void>;
  resendSignUpCode: (email: string) => Promise<void>;
  /** Emails a 6-digit code for choosing a new password. */
  sendPasswordReset: (email: string) => Promise<void>;
  /** Signs in with the emailed code and sets the new password. */
  resetPassword: (email: string, code: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Signed-in user, with the profile fields saved on the account (name, photo version). */
  user: { id: string; email: string | null; meta: Record<string, unknown> } | null;
  /** Saves fields on the account (merged into what's there). */
  updateProfile: (data: Record<string, unknown>) => Promise<void>;
  /** 'changed' when it applies at once, 'confirm' when Supabase emails links to confirm first. */
  updateEmail: (email: string) => Promise<'changed' | 'confirm'>;
  updatePassword: (password: string) => Promise<void>;
  /** Deletes the account, its prompts and its files from the cloud, then signs out. */
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<SyncContext | null>(null);

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function push(client: SupabaseClient, userId: string, store: SyncStoreApi) {
  const d = store.getSnapshot();
  const pf = new Set(d.sync.pendingFolders);
  // Copied prompts go along too, so their counts reach your other devices.
  const pp = new Set([...d.sync.pendingPrompts, ...d.sync.pendingCopies]);
  const folders = d.folders.filter((f) => pf.has(f.id));
  const prompts = d.prompts.filter((p) => pp.has(p.id));
  if (folders.length === 0 && prompts.length === 0 && pf.size === 0 && pp.size === 0) return;

  for (const rows of chunks(folders.map((f) => folderToRow(f, userId)), 500)) {
    const { error } = await client.from('folders').upsert(rows, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
  for (const rows of chunks(prompts.map((p) => promptToRow(p, userId)), 500)) {
    const { error } = await client.from('prompts').upsert(rows, { onConflict: 'user_id,id' });
    if (error) throw error;
  }
  store.markPushed({
    folders: Object.fromEntries(folders.map((f) => [f.id, f.modifiedAt])),
    prompts: Object.fromEntries(prompts.map((p) => [p.id, promptVersion(p)])),
  });
}

/** Uploads new attachments before the prompt rows that reference them, and removes deleted ones. */
type OnProgress = (p: SyncProgress | null) => void;

/**
 * Removes deleted attachments, then uploads new ones while there's room under CLOUD_IMAGE_LIMIT.
 * Images over the limit stay queued on this phone and upload automatically once a slot frees up.
 */
async function pushImages(client: SupabaseClient, userId: string, store: SyncStoreApi, onProgress: OnProgress): Promise<ImageUsage | null> {
  if (!imagesSupported) return null;
  const { pendingImageUploads, pendingImageDeletes } = store.getSnapshot().sync;
  await deleteRemoteImages(client, userId, pendingImageDeletes);
  store.markImagesSynced({ uploaded: [], deleted: pendingImageDeletes });

  const remote = await listRemoteImages(client, userId);
  const uploaded: string[] = [];
  const waiting: string[] = [];
  let failed = 0;
  const toUpload = pendingImageUploads.filter((id) => {
    if (remote.has(id)) {
      uploaded.push(id); // already in the cloud (e.g. re-queued after signing in again)
      return false;
    }
    return true;
  });
  for (const [i, id] of toUpload.entries()) {
    if (remote.size >= CLOUD_IMAGE_LIMIT) {
      waiting.push(id);
      continue;
    }
    onProgress({ label: 'Uploading images', done: i, total: toUpload.length });
    try {
      // A missing file can't be uploaded from here (another device has it); drop it from the queue.
      if ((await uploadImage(client, userId, id)) === 'done') remote.add(id);
      uploaded.push(id);
    } catch (e) {
      // The server refuses uploads over the limit (row-level security); keep the rest waiting.
      if (/row-level security|policy/i.test(errorText(e))) {
        waiting.push(id);
        remote.add(id); // treat as full for the rest of this pass
        continue;
      }
      // Anything else (the network, or a problem on the server): keep it queued and try again next
      // sync, so one image never holds back your prompts.
      failed++;
    }
  }
  store.markImagesSynced({ uploaded, deleted: [] });
  return { used: Math.min(remote.size, CLOUD_IMAGE_LIMIT), limit: CLOUD_IMAGE_LIMIT, waiting: waiting.length, failed };
}

/** Fetches attachments referenced by prompts that this device doesn't have a file for yet. */
async function pullImages(client: SupabaseClient, userId: string, store: SyncStoreApi, onProgress: OnProgress, onImage: () => void): Promise<number> {
  if (!imagesSupported) return 0;
  const ids = [...new Set(store.getSnapshot().prompts.filter((p) => p.deletedAt === null || p.body || p.title).flatMap((p) => p.images))];
  return downloadMissingImages(client, userId, ids, (done, total) => onProgress({ label: 'Downloading images', done, total }), onImage);
}

async function pullTable<R extends { server_updated_at?: string }>(
  client: SupabaseClient,
  table: 'folders' | 'prompts',
  userId: string,
  since: string | null,
): Promise<R[]> {
  const out: R[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = client.from(table).select('*').eq('user_id', userId);
    if (since) q = q.gt('server_updated_at', since);
    const { data, error } = await q.order('server_updated_at').order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data as R[]));
    if (data.length < PAGE) return out;
  }
}

/** Local changes or image work that haven't reached the cloud yet (copy counts don't count: they just go along). */
function hasUnsentChanges(store: SyncStoreApi) {
  const s = store.getSnapshot().sync;
  return s.pendingPrompts.length + s.pendingFolders.length + s.pendingImageUploads.length + s.pendingImageDeletes.length > 0;
}

/** True when a live change carries a version this phone already has (or a newer one), such as our own upload. */
function alreadyHave(store: SyncStoreApi, table: 'prompts' | 'folders', row: unknown) {
  const r = row as { id?: unknown; modified_at?: unknown; copy_count?: unknown } | null | undefined;
  if (typeof r?.id !== 'string' || r.modified_at == null) return false;
  const d = store.getSnapshot();
  const local = (table === 'prompts' ? d.prompts : d.folders).find((x) => x.id === r.id);
  if (local === undefined || Number(r.modified_at) > local.modifiedAt) return false;
  // Copying doesn't change modified_at, so a copy on another device only shows in the count.
  return !('copyCount' in local) || Number(r.copy_count ?? 0) <= local.copyCount;
}

async function pull(client: SupabaseClient, userId: string, store: SyncStoreApi) {
  const cursor = store.getSnapshot().sync.lastPulledAt;
  const since = cursor ? new Date(Date.parse(cursor) - PULL_OVERLAP_MS).toISOString() : null;
  const [folderRows, promptRows] = await Promise.all([
    pullTable<FolderRow>(client, 'folders', userId, since),
    pullTable<PromptRow>(client, 'prompts', userId, since),
  ]);

  let newest = cursor;
  for (const r of [...folderRows, ...promptRows]) {
    if (r.server_updated_at && (!newest || Date.parse(r.server_updated_at) > Date.parse(newest))) newest = r.server_updated_at;
  }
  store.applyRemote({ folders: folderRows.map(rowToFolder), prompts: promptRows.map(rowToPrompt) }, newest);
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const { ready, sync: store } = usePromptStore();
  const { meta, localRevision, resetForUser, forgetAccount } = store;
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(!supabase);
  const [state, setState] = useState<{ status: 'idle' | 'syncing' | 'synced' | 'error'; error: string | null; lastSyncedAt: number | null }>({
    status: 'idle',
    error: null,
    lastSyncedAt: null,
  });

  const [imagesVersion, setImagesVersion] = useState(0);
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [imageUsage, setImageUsage] = useState<ImageUsage | null>(null);
  const userId = session?.user.id ?? null;
  // Sync only once the store has been switched over to this account.
  const active = ready && userId !== null && meta.userId === userId;

  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });
  // The sync in progress, so a second request (pull to refresh, Sync now) waits for it to finish.
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  // Automatic syncs keep a few seconds apart; manual ones (syncNow) call runSync directly, any time.
  const runSyncRef = useRef<() => Promise<void>>(async () => {});
  const [nextSyncAt, setNextSyncAt] = useState<number | null>(null);
  const [autoSync] = useState(() => createAutoSync(() => void runSyncRef.current(), AUTO_SYNC_COOLDOWN_MS, undefined, setNextSyncAt));

  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => {})
      .finally(() => setAuthChecked(true));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (ready && userId && meta.userId !== userId) resetForUser(userId);
  }, [ready, userId, meta.userId, resetForUser]);

  // `manual`: Sync now or pull to refresh. An automatic sync with nothing of yours to send (a check for
  // changes from your other devices, carrying any copy counts) runs quietly, without the syncing state.
  const runSync = useCallback((manual = false): Promise<void> => {
    // Until the saved prompts are read (or while reading them failed), the store only holds the samples.
    // A sync before the store has switched to this account (the moment after signing in) would send the
    // previous account's queue, so it waits for the switch; the sign-in sync follows straight after.
    if (!supabase || !userId || !ready || storeRef.current.getSnapshot().sync.userId !== userId) return Promise.resolve();
    if (running.current) {
      again.current = true;
      if (manual) setState((s) => ({ ...s, status: 'syncing' }));
      return running.current;
    }
    const client = supabase;
    const quiet = !manual && !hasUnsentChanges(storeRef.current);
    const run = (async () => {
      autoSync.started();
      if (!quiet) setState((s) => ({ ...s, status: 'syncing' }));
      let imagesToRetry = 0;
      try {
        do {
          again.current = false;
          const usage = await pushImages(client, userId, storeRef.current, setProgress);
          if (usage) setImageUsage(usage);
          setProgress(null);
          await push(client, userId, storeRef.current);
          await pull(client, userId, storeRef.current);
          // Each image shows as soon as it lands, so a new phone fills in while the rest download.
          imagesToRetry = await pullImages(client, userId, storeRef.current, setProgress, () => setImagesVersion((v) => v + 1));
          setProgress(null);
        } while (again.current);
        setState({ status: 'synced', error: null, lastSyncedAt: Date.now() });
      } catch (e) {
        setProgress(null);
        setState((s) => ({ ...s, status: 'error', error: shownError(e, "Couldn't reach your account. It will try again soon.") }));
      } finally {
        running.current = null;
        autoSync.finished();
        if (imagesToRetry > 0) autoSync.request(RETRY_MS);
      }
    })();
    running.current = run;
    return run;
  }, [userId, ready, autoSync]);

  useEffect(() => {
    runSyncRef.current = runSync;
  }, [runSync]);

  // Nothing automatic while signed out, or after unmounting.
  useEffect(() => {
    if (!active) autoSync.cancel();
  }, [active, autoSync]);
  useEffect(() => () => autoSync.cancel(), [autoSync]);

  // On sign-in, and after local edits (not copies, which go along with the next sync).
  useEffect(() => {
    if (active) autoSync.request(localRevision === 0 ? 0 : LOCAL_DEBOUNCE_MS);
  }, [active, localRevision, autoSync]);

  // Coming back to the app syncs; leaving it uploads anything unsent right
  // away, so your other devices see the change.
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') autoSync.request();
      else if (s === 'background' && hasUnsentChanges(storeRef.current)) void runSync();
    });
    return () => sub.remove();
  }, [active, autoSync, runSync]);

  // Live updates from other devices. Changes this phone already has (including our own upload
  // coming back) are ignored, so they don't cause a second sync.
  useEffect(() => {
    if (!active || !supabase || !userId) return;
    const client = supabase;
    const onChange = (table: 'prompts' | 'folders') => (payload: { new?: unknown }) => {
      if (!alreadyHave(storeRef.current, table, payload.new)) autoSync.request(400);
    };
    const channel = client
      .channel(`sync-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prompts', filter: `user_id=eq.${userId}` }, onChange('prompts'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'folders', filter: `user_id=eq.${userId}` }, onChange('folders'))
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, [active, userId, autoSync]);

  // Retry after a failure (offline, server hiccup).
  useEffect(() => {
    if (active && state.status === 'error') autoSync.request(RETRY_MS);
  }, [active, state.status, autoSync]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    if (error) throw error;
    return data.session !== null;
  }, []);

  // The email codes need {{ .Token }} in the Supabase "Confirm signup" and "Reset password" email
  // templates; see supabase/EMAIL_SETUP.md.
  const confirmSignUp = useCallback(async (email: string, code: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'signup' });
    if (error) throw error;
  }, []);

  const resendSignUpCode = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    if (error) throw error;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string, code: string, password: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
    if (error) throw error;
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) throw updateError;
  }, []);

  const updateProfile = useCallback(async (data: Record<string, unknown>) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.updateUser({ data });
    if (error) throw error;
  }, []);

  const updateEmail = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const next = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.updateUser({ email: next });
    if (error) throw error;
    return data.user?.email?.toLowerCase() === next ? 'changed' : 'confirm';
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error('Cloud sync isn’t available in this version.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!supabase || !userId) throw new Error('Sign in first.');
    const client = supabase;
    // Storage files aren't removed by the database cascade, so delete everything in the user's folder first.
    for (;;) {
      const { data: files, error } = await client.storage.from(IMAGE_BUCKET).list(userId, { limit: 100 });
      if (error) throw error;
      if (!files || files.length === 0) break;
      const { error: rmError } = await client.storage.from(IMAGE_BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
      if (rmError) throw rmError;
      if (files.length < 100) break;
    }
    const { error } = await client.rpc('delete_my_account');
    if (error) {
      throw new Error(
        /delete_my_account/.test(error.message)
          ? "Deleting accounts isn't available right now. Write to us and we'll delete it for you."
          : shownError(error, "Couldn't delete the account. Try again."),
      );
    }
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
    forgetAccount();
    setState({ status: 'idle', error: null, lastSyncedAt: null });
  }, [userId, forgetAccount]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setState({ status: 'idle', error: null, lastSyncedAt: null });
  }, []);

  const syncNow = useCallback(() => runSync(true), [runSync]);

  const heldBackImages = imageUsage?.waiting ?? 0;
  const unsentCount =
    meta.pendingPrompts.length +
    meta.pendingFolders.length +
    meta.pendingImageDeletes.length +
    Math.max(0, meta.pendingImageUploads.length - heldBackImages);

  const pendingCount = meta.pendingPrompts.length + meta.pendingFolders.length + meta.pendingImageUploads.length;
  const value = useMemo<SyncContext>(
    () => ({
      status: !supabase
        ? 'unconfigured'
        : !userId
          ? 'signed-out'
          : (state.status === 'synced' || state.status === 'idle') && unsentCount > 0
            ? 'waiting'
            : state.status,
      error: state.error,
      lastSyncedAt: state.lastSyncedAt,
      authChecked,
      email: session?.user.email ?? null,
      user: session ? { id: session.user.id, email: session.user.email ?? null, meta: session.user.user_metadata ?? {} } : null,
      updateProfile,
      updateEmail,
      updatePassword,
      deleteAccount,
      pendingCount,
      unsentCount,
      nextSyncAt: userId ? nextSyncAt : null,
      imagesVersion,
      syncNow,
      progress,
      imageUsage: userId ? imageUsage : null,
      signIn,
      signUp,
      confirmSignUp,
      resendSignUpCode,
      sendPasswordReset,
      resetPassword,
      signOut,
    }),
    [userId, session, authChecked, state, pendingCount, unsentCount, nextSyncAt, imagesVersion, progress, imageUsage, syncNow, signIn, signUp, confirmSignUp, resendSignUpCode, sendPasswordReset, resetPassword, signOut, updateProfile, updateEmail, updatePassword, deleteAccount],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSync() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSync must be used inside SyncProvider');
  return ctx;
}
