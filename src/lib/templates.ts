// Placeholders look like {{name}} or {{name|default}}; names may contain spaces, e.g. {{target audience}}.
export const PLACEHOLDER = /\{\{\s*([^{}|]+?)\s*(?:\|\s*([^{}]*?)\s*)?\}\}/g;

/*
 * Smarter blanks (Premium builds them; filling them is free). Each is still a plain {{...}}, so copies of the app from
 * before them still show something sensible: the name as the label and the rest as the default.
 *   {{platform|LinkedIn|Instagram|X}}       a choice: two or more options, the first is the default
 *   {{posts #|5}}                            a number: the name ends in " #"
 *   {{deadline @}}                           a date: the name ends in " @"
 *   {{call to action ?|End with a question.}} a line you can switch off: the name ends in " ?", the rest is the line
 * A plain blank's default with a "|" in it reads as choices since these came in (it never was a sensible default).
 */
export type BlankKind = 'text' | 'choice' | 'number' | 'date' | 'optional';

export type Blank = {
  /** The name as written, marks included: what the values are keyed by. */
  name: string;
  /** The name as a field label: "number_of_posts #" reads "Number of posts". */
  label: string;
  kind: BlankKind;
  /** The default (a choice's first option; an optional line's own words), or '' for none. */
  fallback: string;
  /** A choice's options, in order. */
  options: string[];
};

/** The value of a switched-off optional line. Not something anyone types. */
export const BLANK_OFF = '\u2205off';

const MARKS: Record<string, BlankKind> = { '#': 'number', '@': 'date', '?': 'optional' };

/** Reads one placeholder's name and the text after its first "|". */
export function parseBlank(name: string, rest?: string): Blank {
  const after = (rest ?? '').trim();
  const mark = /\s([#@?])$/.exec(name);
  const kind: BlankKind = mark ? MARKS[mark[1]] : after.includes('|') ? 'choice' : 'text';
  const options =
    kind === 'choice'
      ? after
          .split('|')
          .map((o) => o.trim())
          .filter(Boolean)
      : [];
  const fallback = kind === 'choice' ? (options[0] ?? '') : kind === 'optional' ? after : after.split('|')[0].trim();
  return { name, label: blankLabel(name), kind, fallback, options };
}

/** A blank's name as a field label: marks dropped, "number_of_posts" reads "Number of posts". */
export function blankLabel(name: string): string {
  const words = name
    .replace(/\s[#@?]$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A blank's label as it reads inside a sentence: lower case, but “I” stays “I” ("what I need to do"). */
export const blankInline = (label: string) => label.toLowerCase().replace(/(^|\s)i(?=$|[\s’'])/g, '$1I');

/** Each blank once, in the order it first appears. A name used twice takes its first spelling's kind and default. */
export function extractBlanks(body: string): Blank[] {
  const seen = new Map<string, Blank>();
  for (const m of body.matchAll(PLACEHOLDER)) if (!seen.has(m[1])) seen.set(m[1], parseBlank(m[1], m[2]));
  return [...seen.values()];
}

/** Unique placeholder names, in the order they first appear. */
export function extractVariables(body: string): string[] {
  return [...new Set([...body.matchAll(PLACEHOLDER)].map((m) => m[1]))];
}

/** Defaults: what a blank holds before anything is typed. The first default given for a name wins. */
export function extractDefaults(body: string): Record<string, string> {
  const out: Record<string, string> = Object.create(null);
  for (const m of body.matchAll(PLACEHOLDER)) {
    if (m[1] in out) continue;
    const b = parseBlank(m[1], m[2]);
    if (b.fallback) out[m[1]] = b.fallback;
  }
  return out;
}

/** A blank as plain words for previews: its default, or its name in brackets. */
export const plainBlanks = (body: string) =>
  body.replace(PLACEHOLDER, (_, name: string, rest?: string) => {
    const b = parseBlank(name, rest);
    return b.fallback || `[${blankInline(b.label)}]`;
  });

// Where a switched-off line was, until the tidy below removes it.
const GONE = '\u0003';

/**
 * Replaces each placeholder with its value, falling back to its default. Blanks with no default stay as {{name}}. A
 * line switched off goes, and so does the line it stood on if nothing else is left there.
 */
export function fillTemplate(body: string, values: Record<string, string>): string {
  const filled = body.replace(PLACEHOLDER, (match, name: string, rest?: string) => {
    const value = Object.hasOwn(values, name) ? values[name] : '';
    const b = parseBlank(name, rest);
    if (b.kind === 'optional') return value === BLANK_OFF ? GONE : value.length ? value : b.fallback;
    return value.length && value !== BLANK_OFF ? value : b.fallback || match;
  });
  if (!filled.includes(GONE)) return filled;
  return filled
    .split('\n')
    .filter((line) => !(line.includes(GONE) && !line.replaceAll(GONE, '').trim()))
    .join('\n')
    .replace(/ ?\u0003/g, '');
}

/** Rough token estimate (~4 characters per token for English), good enough to gauge prompt length. */
export const estimateTokens = (text: string) => Math.ceil(text.trim().length / 4);

// ---- Writing smarter blanks (the editor's blank maker) ----

/** A blank's name may not hold braces or "|", and its end must not look like another kind's mark. */
export function cleanBlankName(name: string): string {
  return name
    .replace(/[{}|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s?[#@?]+$/, '')
    .trim();
}

const cleanPart = (s: string) => s.replace(/[{}|]/g, '').replace(/\s+/g, ' ').trim();

/** The text for a new blank of a kind. Returns '' when there isn't enough to make one (no name, or under two options). */
export function writeBlank(kind: BlankKind, name: string, extra: { options?: string[]; fallback?: string } = {}): string {
  const n = cleanBlankName(name);
  if (!n) return '';
  const fallback = cleanPart(extra.fallback ?? '');
  switch (kind) {
    case 'choice': {
      const options = [...new Set((extra.options ?? []).map(cleanPart).filter(Boolean))];
      return options.length >= 2 ? `{{${n}|${options.join('|')}}}` : '';
    }
    case 'number':
      return `{{${n} #${/^-?\d+(\.\d+)?$/.test(fallback) ? `|${fallback}` : ''}}}`;
    case 'date':
      return `{{${n} @${fallback ? `|${fallback}` : ''}}}`;
    case 'optional':
      return fallback ? `{{${n} ?|${fallback}}}` : '';
    default:
      return `{{${n}${fallback ? `|${fallback}` : ''}}}`;
  }
}

// ---- Dates for date blanks ----

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Friday 18 December", with the year when it isn't this year. */
export function formatBlankDate(d: Date, now: Date = new Date()): string {
  const year = d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}${year}`;
}

/** The quick picks a date blank offers, from today. */
export function quickDates(now: Date = new Date()): { label: string; date: Date }[] {
  const day = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  const toMonday = ((8 - now.getDay()) % 7) || 7;
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return [
    { label: 'Today', date: day(0) },
    { label: 'Tomorrow', date: day(1) },
    { label: 'Next Monday', date: day(toMonday) },
    { label: 'In a week', date: day(7) },
    { label: 'End of the month', date: endOfMonth },
  ];
}
