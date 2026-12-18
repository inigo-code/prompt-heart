// Word-by-word differences between two versions of a prompt (Premium: Compare versions). Plain logic, so it's tested
// on its own. Runs on the phone: Myers' diff over words, spaces and punctuation, after the common start and end are
// set aside, so a long prompt with a small change stays quick.

export type DiffPart = { kind: 'same' | 'added' | 'removed'; text: string; change?: number };

/** One change: what went and what came in its place, as the screen lists them. */
export type Change = { index: number; removed: string; added: string };

export type Diff = { parts: DiffPart[]; changes: Change[]; wordsAdded: number; wordsRemoved: number };

// Words (letters with their marks, so Tamil holds together), runs of spaces, and single other characters.
const TOKEN = /[\p{L}\p{M}\p{N}_'’]+|\s+|[^\p{L}\p{M}\p{N}_'’\s]/gu;
const isWord = (t: string) => /[\p{L}\p{N}]/u.test(t);

export const tokenize = (text: string): string[] => text.match(TOKEN) ?? [];

type Op = { kind: DiffPart['kind']; token: string };

/** The shortest edit from a to b (Myers), as same, removed and added tokens in reading order. */
function myers(a: string[], b: string[]): Op[] {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const v = new Int32Array(2 * max + 2);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[max + k - 1] < v[max + k + 1]) ? v[max + k + 1] : v[max + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[max + k] = x;
      if (x >= n && y >= m) return backtrack(trace, a, b, max, d);
    }
  }
  return [];
}

function backtrack(trace: Int32Array[], a: string[], b: string[], max: number, last: number): Op[] {
  const ops: Op[] = [];
  let x = a.length;
  let y = b.length;
  for (let d = last; d >= 0; d--) {
    const v = trace[d];
    const k = x - y;
    const prevK = d === 0 ? 0 : k === -d || (k !== d && v[max + k - 1] < v[max + k + 1]) ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : v[max + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      ops.push({ kind: 'same', token: a[x] });
    }
    if (d === 0) break;
    if (x === prevX) {
      y--;
      ops.push({ kind: 'added', token: b[y] });
    } else {
      x--;
      ops.push({ kind: 'removed', token: a[x] });
    }
  }
  return ops.reverse();
}

/** How `after` differs from `before`, word by word, with the changes numbered in reading order. */
export function diffWords(before: string, after: string): Diff {
  const a = tokenize(before);
  const b = tokenize(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const ops: Op[] = [
    ...a.slice(0, start).map((token) => ({ kind: 'same' as const, token })),
    ...myers(a.slice(start, a.length - end), b.slice(start, b.length - end)),
    ...a.slice(a.length - end).map((token) => ({ kind: 'same' as const, token })),
  ];
  return group(ops);
}

/**
 * Joins the tokens into parts, and the parts into changes. A space alone between two changes belongs to the change,
 * so "the code" replaced by "a fix" reads as one change, not two.
 */
function group(ops: Op[]): Diff {
  // A lone run of spaces between two edits counts as part of the edit, on both sides.
  const merged: Op[] = [];
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i];
    const between = o.kind === 'same' && /^\s+$/.test(o.token) && i > 0 && i < ops.length - 1 && ops[i - 1].kind !== 'same' && ops[i + 1].kind !== 'same';
    if (between) merged.push({ kind: 'removed', token: o.token }, { kind: 'added', token: o.token });
    else merged.push(o);
  }
  const parts: DiffPart[] = [];
  const changes: Change[] = [];
  let wordsAdded = 0;
  let wordsRemoved = 0;
  let i = 0;
  while (i < merged.length) {
    if (merged[i].kind === 'same') {
      let text = '';
      while (i < merged.length && merged[i].kind === 'same') text += merged[i++].token;
      parts.push({ kind: 'same', text });
      continue;
    }
    let removed = '';
    let added = '';
    while (i < merged.length && merged[i].kind !== 'same') {
      if (merged[i].kind === 'removed') {
        removed += merged[i].token;
        if (isWord(merged[i].token)) wordsRemoved++;
      } else {
        added += merged[i].token;
        if (isWord(merged[i].token)) wordsAdded++;
      }
      i++;
    }
    // Spaces on both sides of a change are the same space: keep them out of the change.
    const index = changes.length;
    if (removed) parts.push({ kind: 'removed', text: removed, change: index });
    if (added) parts.push({ kind: 'added', text: added, change: index });
    changes.push({ index, removed, added });
  }
  // Spaces counted into both sides of a change come out evenly; a change that is only spaces isn't one.
  const real = changes.filter((c) => c.removed.trim() || c.added.trim());
  if (real.length !== changes.length) return relabel(parts, real, wordsAdded, wordsRemoved);
  return { parts, changes, wordsAdded, wordsRemoved };
}

function relabel(parts: DiffPart[], real: Change[], wordsAdded: number, wordsRemoved: number): Diff {
  const keep = new Map(real.map((c, i) => [c.index, i]));
  const out: DiffPart[] = [];
  for (const p of parts) {
    if (p.kind === 'same' || keep.has(p.change!)) {
      out.push(p.kind === 'same' ? p : { ...p, change: keep.get(p.change!) });
    } else if (p.kind === 'added') {
      // A spaces-only change: the newer spacing stands, as plain text.
      out.push({ kind: 'same', text: p.text });
    }
  }
  return { parts: out, changes: real.map((c, i) => ({ ...c, index: i })), wordsAdded, wordsRemoved };
}

/** The newer text with one change put back the way it was before. */
export function putBack(diff: Diff, index: number): string {
  return diff.parts
    .filter((p) => p.kind === 'same' || (p.change === index ? p.kind === 'removed' : p.kind === 'added'))
    .map((p) => p.text)
    .join('');
}

/** The newer text, rebuilt (what the parts add up to). */
export const newerText = (diff: Diff) =>
  diff.parts
    .filter((p) => p.kind !== 'removed')
    .map((p) => p.text)
    .join('');

const clip = (s: string, words = 6) => {
  const w = s.trim().split(/\s+/);
  return w.length > words ? `${w.slice(0, words).join(' ')}…` : s.trim();
};

/** A change in words, the way the board lists them: “helpful” became “senior”, Added “worst first”. */
export function describeChange(c: Change): string {
  const removed = c.removed.trim();
  const added = c.added.trim();
  if (removed && added) return `“${clip(removed)}” became “${clip(added)}”`;
  if (added) return `Added “${clip(added)}”`;
  return `Removed “${clip(removed)}”`;
}

/** "3 changes · 7 words added, 4 removed" */
export function summarize(diff: Diff): string {
  const n = diff.changes.length;
  if (!n) return 'No changes';
  const counts = [diff.wordsAdded ? `${diff.wordsAdded} ${diff.wordsAdded === 1 ? 'word' : 'words'} added` : '', diff.wordsRemoved ? `${diff.wordsRemoved} removed` : ''].filter(Boolean).join(', ');
  return `${n} ${n === 1 ? 'change' : 'changes'}${counts ? ` · ${counts}` : ''}`;
}
