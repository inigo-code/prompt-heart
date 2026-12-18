export type Prompt = {
  id: string;
  title: string;
  body: string;
  folderId: string | null;
  tags: string[];
  pinned: boolean;
  /** Attached image ids (files live in the images folder and in cloud storage). Never copied with the prompt. */
  images: string[];
  copyCount: number;
  createdAt: number;
  /** Last content edit; drives the "recent" sort. */
  updatedAt: number;
  lastCopiedAt: number | null;
  /** Last change of any kind; drives sync conflict resolution. */
  modifiedAt: number;
  /** Soft delete: the prompt sits in Trash, and the deletion can sync to other devices. */
  deletedAt: number | null;
  /**
   * A chain's steps (Premium). The body is always the steps joined (lib/chain.ts), so a phone without them sees one
   * ordinary prompt. Null when a chain was turned back into one prompt, so that change syncs too.
   */
  steps?: ChainStep[] | null;
};

/** One step of a chain: what's copied, and a note to yourself that isn't. */
export type ChainStep = { title: string; body: string; note?: string };

/**
 * A smart category's rules (Premium), read as one sentence: every rule given must hold; a list rule holds when any
 * item in it does. A smart category holds no prompts of its own; it shows the ones that fit.
 */
export type SmartRules = {
  /** In any of these categories. */
  folders?: string[];
  /** Has any of these tags. */
  tags?: string[];
  /** Copied at least this many times. */
  minCopies?: number;
  /** Copied in the last this many days. */
  copiedWithinDays?: number;
  /** Not copied for at least this many days (or never). */
  idleDays?: number;
  /** Has blanks to fill. */
  hasBlanks?: boolean;
};

export type Folder = {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  modifiedAt: number;
  deletedAt: number | null;
  /** Set on a smart category (Premium). Absent on an ordinary one. */
  rules?: SmartRules;
  /** The category this one sits inside, one level deep. Absent or null at the top. */
  parentId?: string | null;
};

export type SyncMeta = {
  /** Account this device last synced with; a different account triggers a full upload. */
  userId: string | null;
  /** Server timestamp of the newest change pulled so far. */
  lastPulledAt: string | null;
  /** Ids changed locally that the server hasn't confirmed yet. */
  pendingPrompts: string[];
  /** Ids copied since the last sync. Copy counts go along with the next sync rather than starting one. */
  pendingCopies: string[];
  pendingFolders: string[];
  /** Image ids to upload to / remove from cloud storage. */
  pendingImageUploads: string[];
  pendingImageDeletes: string[];
};

export type StoreData = {
  version: 2;
  prompts: Prompt[];
  folders: Folder[];
  sync: SyncMeta;
};

export type PromptDraft = Pick<Prompt, 'title' | 'body' | 'folderId' | 'tags' | 'pinned' | 'images' | 'steps'>;
