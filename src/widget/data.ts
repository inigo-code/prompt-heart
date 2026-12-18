import AsyncStorage from '@react-native-async-storage/async-storage';

import { setPaperSet } from '@/lib/paper';
import { extractVariables } from '@/lib/templates';
import { PROMPTS_STORAGE_KEY, SETTINGS_STORAGE_KEY } from '@/lib/storageKeys';
import { withMintAccent } from '@/settings/SettingsProvider';
import type { Settings } from '@/settings/SettingsProvider';
import { migrate } from '@/store/merge';
import type { Folder, Prompt } from '@/store/types';

/** Must match the widgets' `name`s in app.json. */
export const WIDGET_NAME = 'Prompts';
/** Premium: one category's prompts on its paper, and a grid of small cards that copy in one tap. */
export const CATEGORY_WIDGET = 'Category';
export const QUICK_WIDGET = 'QuickCopy';
/** Whether this phone has Premium, written by the app, so the widgets know when it isn't running. */
const WIDGET_PREMIUM_KEY = 'promptheart/widget-premium';
/** Which category each Category widget shows, by the widget's id. */
const WIDGET_FOLDER_PREFIX = 'promptheart/widget-folder/';
/** Copies made from the widget while the app was closed, counted when the app next opens. */
const WIDGET_COPY_PREFIX = 'promptheart/widget-copy/';
/** The single list 1.8.0 kept them in, read once so nothing queued before this update is lost. */
const WIDGET_COPIES_KEY = 'promptheart/widget-copies';
/** Enough for the tallest widget; each widget shows as many as fit its height. */
const MAX_ROWS = 12;

export type WidgetPrompt = {
  id: string;
  title: string;
  body: string;
  /** The category's name and colour, or the start of the text when there's no category. */
  note: string;
  color: string | null;
  blanks: number;
};

export type WidgetData = Pick<Settings, 'appLock' | 'themeMode' | 'accent' | 'papers'> & { prompts: WidgetPrompt[] };

const newest = (p: Prompt) => Math.max(p.lastCopiedAt ?? 0, p.updatedAt);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Pinned prompts first, then the most copied, then the newest. With `folderId`, only that category's prompts. */
export function widgetPrompts(prompts: Prompt[], folders: Folder[], { folderId, max = MAX_ROWS }: { folderId?: string; max?: number } = {}): WidgetPrompt[] {
  const live = prompts.filter((p) => p.deletedAt === null && (p.title || p.body) && (!folderId || p.folderId === folderId));
  const pinned = live.filter((p) => p.pinned).sort((a, b) => newest(b) - newest(a));
  const rest = live.filter((p) => !p.pinned).sort((a, b) => b.copyCount - a.copyCount || newest(b) - newest(a));
  const byId = new Map(folders.filter((f) => f.deletedAt === null).map((f) => [f.id, f]));
  return [...pinned, ...rest].slice(0, max).map((p) => {
    const folder = p.folderId ? byId.get(p.folderId) : undefined;
    const blanks = extractVariables(p.body).length;
    const start = p.body.replace(/\s+/g, ' ').trim();
    return {
      id: p.id,
      title: p.title || start.slice(0, 60) || 'Untitled',
      body: p.body,
      note: blanks ? plural(blanks, 'blank') + ' to fill' : (folder?.name ?? start),
      color: folder?.color ?? null,
      blanks,
    };
  });
}

type WidgetSettings = Pick<Settings, 'appLock' | 'widgetWhileLocked' | 'themeMode' | 'accent' | 'papers'>;
const WIDGET_DEFAULTS: WidgetSettings = { appLock: false, widgetWhileLocked: false, themeMode: 'system', accent: 'mint', papers: 'playful' };

export function widgetData(prompts: Prompt[], folders: Folder[], settings: WidgetSettings): WidgetData {
  return { appLock: settings.appLock && !settings.widgetWhileLocked, themeMode: settings.themeMode, accent: settings.accent, papers: settings.papers, prompts: widgetPrompts(prompts, folders) };
}

export type WidgetFolder = { id: string; name: string; color: string };

/** Ordinary categories a Category widget can show (smart ones fill themselves, so they aren't offered). */
export const widgetFolders = (folders: Folder[]): WidgetFolder[] =>
  folders.filter((f) => f.deletedAt === null && !f.rules).map((f) => ({ id: f.id, name: f.name, color: f.color }));

/** Whether Premium is on, and whether it's sold in this build at all (only the Google Play version sells it). */
export type WidgetPremium = { premium: boolean; sold: boolean };
export type CategoryWidgetData = Pick<WidgetData, 'appLock' | 'themeMode' | 'accent' | 'papers'> & WidgetPremium & { folder: WidgetFolder | null; prompts: WidgetPrompt[] };
export type QuickWidgetData = WidgetData & WidgetPremium;

export function categoryWidgetData(base: WidgetData, prompts: Prompt[], folders: Folder[], folderId: string | null, { premium, sold }: WidgetPremium): CategoryWidgetData {
  const folder = widgetFolders(folders).find((f) => f.id === folderId) ?? null;
  return { appLock: base.appLock, themeMode: base.themeMode, accent: base.accent, papers: base.papers, premium, sold, folder, prompts: folder ? widgetPrompts(prompts, folders, { folderId: folder.id }) : [] };
}

export function quickWidgetData(base: WidgetData, { premium, sold }: WidgetPremium): QuickWidgetData {
  return { ...base, premium, sold, prompts: base.prompts.slice(0, 6) };
}

/** Everything the widgets draw from, read straight from the app's storage when the app isn't running. */
export async function readWidgetStore(): Promise<{ prompts: Prompt[]; folders: Folder[]; data: WidgetData; access: WidgetPremium }> {
  const [data, store, premium] = await Promise.all([
    readWidgetData(),
    AsyncStorage.getItem(PROMPTS_STORAGE_KEY)
      .then((raw) => (raw ? migrate(JSON.parse(raw)) : null))
      .catch(() => null),
    AsyncStorage.getItem(WIDGET_PREMIUM_KEY).catch(() => null),
  ]);
  // The widgets draw on the papers the app uses: the chosen set with Premium, Playful without.
  // Saved as open, locked or hidden ('1' and '0' by earlier builds of this code).
  const access: WidgetPremium = { premium: premium === 'open' || premium === '1', sold: premium !== 'hidden' };
  setPaperSet(access.premium ? data.papers : 'playful');
  return { prompts: store?.prompts ?? [], folders: store?.folders ?? [], data, access };
}

export async function setWidgetPremium(access: 'open' | 'locked' | 'hidden') {
  await AsyncStorage.setItem(WIDGET_PREMIUM_KEY, access).catch(() => {});
}

export async function readWidgetFolder(widgetId: number): Promise<string | null> {
  return AsyncStorage.getItem(`${WIDGET_FOLDER_PREFIX}${widgetId}`).catch(() => null);
}

export async function setWidgetFolder(widgetId: number, folderId: string) {
  await AsyncStorage.setItem(`${WIDGET_FOLDER_PREFIX}${widgetId}`, folderId);
}

export async function forgetWidgetFolder(widgetId: number) {
  await AsyncStorage.removeItem(`${WIDGET_FOLDER_PREFIX}${widgetId}`).catch(() => {});
}

/** What the widget shows when the app isn't running: read straight from the app's storage. */
export async function readWidgetData(): Promise<WidgetData> {
  const [rawStore, rawSettings] = await Promise.all([
    AsyncStorage.getItem(PROMPTS_STORAGE_KEY).catch(() => null),
    AsyncStorage.getItem(SETTINGS_STORAGE_KEY).catch(() => null),
  ]);
  let settings = WIDGET_DEFAULTS;
  try {
    if (rawSettings) settings = { ...WIDGET_DEFAULTS, ...withMintAccent(JSON.parse(rawSettings)) };
  } catch {}
  try {
    const store = rawStore ? migrate(JSON.parse(rawStore)) : null;
    return widgetData(store?.prompts ?? [], store?.folders ?? [], settings);
  } catch {
    return widgetData([], [], settings);
  }
}

export type WidgetCopy = { id: string; at: number };

/** One key per copy, so two quick taps can't overwrite each other. */
export async function queueWidgetCopy(id: string) {
  const at = Date.now();
  await AsyncStorage.setItem(`${WIDGET_COPY_PREFIX}${at}/${id}`, JSON.stringify({ id, at }));
}

const validCopy = (c: Partial<WidgetCopy> | null): c is WidgetCopy => typeof c?.id === 'string' && typeof c.at === 'number';

function parseCopies(raw: string | null): WidgetCopy[] {
  try {
    return raw ? [JSON.parse(raw)].flat().filter(validCopy) : [];
  } catch {
    return [];
  }
}

/**
 * Takes the widget's copies out of storage so the app can count them once. Only the keys it read are
 * removed, so a copy made meanwhile waits for next time. If removing fails nothing is counted yet.
 */
export async function takeWidgetCopies(): Promise<WidgetCopy[]> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k === WIDGET_COPIES_KEY || k.startsWith(WIDGET_COPY_PREFIX));
    if (!keys.length) return [];
    const entries = await AsyncStorage.multiGet(keys);
    await AsyncStorage.multiRemove(keys);
    return entries.flatMap(([, raw]) => parseCopies(raw)).sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}
