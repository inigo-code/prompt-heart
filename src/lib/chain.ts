// Prompt chains (Premium): a prompt whose text runs in steps. Plain logic, tested on its own.
import type { ChainStep, Prompt } from '@/store/types';

export const MAX_STEPS = 12;

/**
 * The steps as one text, which is what the prompt's body holds: a phone without chains, or a copy of the whole
 * prompt, gets every step in order under its own heading. Notes stay out; they're for you, not the AI.
 */
export function joinSteps(steps: ChainStep[]): string {
  return steps
    .map((s, i) => {
      const head = `**${i + 1}. ${s.title.trim() || `Step ${i + 1}`}**`;
      const body = s.body.trim();
      return body ? `${head}\n${body}` : head;
    })
    .join('\n\n');
}

/** The prompt's steps when it is a chain whose text still matches them. Text changed elsewhere wins: no steps. */
export function chainSteps(p: Pick<Prompt, 'body' | 'steps'>): ChainStep[] | null {
  if (!p.steps?.length) return null;
  return joinSteps(p.steps) === p.body ? p.steps : null;
}

export const isChain = (p: Pick<Prompt, 'body' | 'steps'>) => chainSteps(p) !== null;

/** Reads steps from storage or sync; anything unexpected is left out rather than trusted. */
export function readSteps(v: unknown): ChainStep[] | null {
  if (!Array.isArray(v)) return null;
  const steps = v
    .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null && typeof s.title === 'string' && typeof s.body === 'string')
    .slice(0, MAX_STEPS)
    .map((s) => {
      const step: ChainStep = { title: s.title as string, body: s.body as string };
      if (typeof s.note === 'string' && s.note.trim()) step.note = s.note;
      return step;
    });
  return steps.length ? steps : null;
}

/**
 * Splits a prompt into first steps when it becomes a chain: by its own numbered headings if it has them, otherwise
 * by paragraphs when there are a few, otherwise as one step to build on.
 */
export function stepsFrom(title: string, body: string): ChainStep[] {
  const text = body.trim();
  const heads = [...text.matchAll(/^(?:\*\*)?\s*(?:step\s+)?(\d{1,2})[.):]\s+(.+?)(?:\*\*)?\s*$/gim)];
  if (heads.length >= 2) {
    return heads.slice(0, MAX_STEPS).map((m, i) => {
      const start = (m.index ?? 0) + m[0].length;
      const end = heads[i + 1]?.index ?? text.length;
      return { title: m[2].replace(/\*\*$/, '').trim(), body: text.slice(start, end).trim() };
    });
  }
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length >= 2 && paragraphs.length <= MAX_STEPS) {
    return paragraphs.map((p, i) => ({ title: firstWords(p) || `Step ${i + 1}`, body: p }));
  }
  return [{ title: title.trim() || 'Step 1', body: text }];
}

const firstWords = (p: string) => {
  const words = p.replace(/[*_#`>{}]/g, '').split(/\s+/).filter(Boolean);
  return words.length > 5 ? `${words.slice(0, 5).join(' ')}…` : words.join(' ');
};

/** A step's subtitle when it isn't open: its note, or the start of its text. */
export function stepSummary(s: ChainStep): string {
  if (s.note?.trim()) return s.note.trim();
  const plain = s.body.replace(/\{\{\s*([^{}|]+?)\s*(?:\|[^{}]*)?\}\}/g, (_, n: string) => n.replace(/\s[#@?]$/, '')).replace(/[*_`#>]/g, '');
  const line = plain.split('\n').find((l) => l.trim()) ?? '';
  return line.length > 60 ? `${line.slice(0, 58).trimEnd()}…` : line.trim();
}
