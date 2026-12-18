// What you last typed into each prompt's {{blanks}}, so the fill-in sheet can start from it.
// Kept on this phone only and never synced: the answers can be personal.

/** A set of answers saved by name (Premium), such as "LinkedIn, founders", picked again in one tap. */
export type AnswerSet = { name: string; values: Record<string, string> };

/** Prompt id -> when the blanks were last used, the values typed, and any answer sets saved by name. */
export type BlankMemory = Record<string, { at: number; values: Record<string, string>; sets?: AnswerSet[] }>;

/** The most answer sets one prompt keeps; saving one more lets the oldest go. */
export const MAX_ANSWER_SETS = 12;

/** Only the most recently used prompts are remembered, so the saved value stays small. */
export const MAX_REMEMBERED_PROMPTS = 200;

/**
 * Records a prompt's values, dropping the least recently used prompts beyond the cap. Prompts with saved answer sets
 * are let go last: those were kept on purpose.
 */
/**
 * Remembers what was typed, on top of what was typed before: a chain's steps share one prompt's answers, so an answer
 * typed in step 1 is there in step 3 (Prompt chains), and a blank left out of an edit keeps its answer if it comes back.
 */
export function rememberBlanks(memory: BlankMemory, promptId: string, values: Record<string, string>, at: number): BlankMemory {
  return capped({ ...memory, [promptId]: { ...memory[promptId], at, values: { ...memory[promptId]?.values, ...values } } });
}

function capped(next: BlankMemory): BlankMemory {
  const ids = Object.keys(next);
  if (ids.length <= MAX_REMEMBERED_PROMPTS) return next;
  ids.sort((a, b) => Number(!!next[b].sets?.length) - Number(!!next[a].sets?.length) || next[b].at - next[a].at);
  return Object.fromEntries(ids.slice(0, MAX_REMEMBERED_PROMPTS).map((id) => [id, next[id]]));
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Saves a named set of answers for a prompt, newest first. A set with the same name is replaced. */
export function saveAnswerSet(memory: BlankMemory, promptId: string, set: AnswerSet, at: number): BlankMemory {
  const entry = memory[promptId] ?? { at, values: { ...set.values } };
  const name = set.name.trim();
  if (!name) return memory;
  const sets = [{ name, values: { ...set.values } }, ...(entry.sets ?? []).filter((s) => !sameName(s.name, name))].slice(0, MAX_ANSWER_SETS);
  return capped({ ...memory, [promptId]: { ...entry, at, sets } });
}

/** Removes a prompt's answer set by name. The same object comes back when there's nothing to remove. */
export function removeAnswerSet(memory: BlankMemory, promptId: string, name: string): BlankMemory {
  const entry = memory[promptId];
  if (!entry?.sets?.some((s) => sameName(s.name, name))) return memory;
  const sets = entry.sets.filter((s) => !sameName(s.name, name));
  return { ...memory, [promptId]: sets.length ? { ...entry, sets } : { at: entry.at, values: entry.values } };
}

/** A name for a set of answers from its first two short words, the way the board shows it: "LinkedIn, founders". */
export function nameForAnswers(order: string[], values: Record<string, string>, off = ''): string {
  const short = order.map((n) => (values[n] ?? '').trim()).filter((v) => v && v !== off && v.length <= 24 && !v.includes('\n'));
  // Words name a set better than numbers do: "LinkedIn, founders" rather than "5, LinkedIn".
  const numeric = (v: string) => /^[\d.,\s]+$/.test(v);
  const parts = [...short.filter((v) => !numeric(v)), ...short.filter(numeric)].slice(0, 2);
  return parts.join(', ') || 'My answers';
}

/** Forgets the prompts `keep` says no to. Returns the same object when nothing goes, so callers can skip a save. */
export function forgetBlanks(memory: BlankMemory, keep: (promptId: string) => boolean): BlankMemory {
  const ids = Object.keys(memory);
  const kept = ids.filter(keep);
  if (kept.length === ids.length) return memory;
  return Object.fromEntries(kept.map((id) => [id, memory[id]]));
}

const stringsOf = (v: Record<string, unknown>) => Object.fromEntries(Object.entries(v).filter((kv): kv is [string, string] => typeof kv[1] === 'string'));

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads saved memory, skipping anything that isn't in the expected shape. */
export function parseBlankMemory(raw: string | null): BlankMemory {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) return {};
  const out: BlankMemory = {};
  for (const [id, entry] of Object.entries(parsed)) {
    if (!isRecord(entry) || typeof entry.at !== 'number' || !isRecord(entry.values)) continue;
    out[id] = { at: entry.at, values: stringsOf(entry.values) };
    const sets = Array.isArray(entry.sets)
      ? entry.sets.filter((x): x is { name: string; values: Record<string, unknown> } => isRecord(x) && typeof x.name === 'string' && isRecord(x.values))
      : [];
    if (sets.length) out[id].sets = sets.map((x) => ({ name: x.name, values: stringsOf(x.values) }));
  }
  return out;
}
