// Premium: what goes on a prompt card. The opening sentence as a headline, and the rest clipped to fit a picture.
import type { PreviewPart } from '@/lib/format';

const END = /[.?!:](?=\s|$)/;

/** Splits a prompt's preview at the end of its first sentence, if that comes soon enough to be a headline. */
export function cardSplit(parts: PreviewPart[], longest = 140): { head: PreviewPart[]; rest: PreviewPart[] } {
  const head: PreviewPart[] = [];
  let length = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const m = part.blank ? null : END.exec(part.text);
    if (m && length + m.index < longest) {
      head.push({ text: part.text.slice(0, m.index + 1) });
      const after = part.text.slice(m.index + 1).trimStart();
      return { head, rest: [...(after ? [{ text: after }] : []), ...parts.slice(i + 1)] };
    }
    length += part.text.length;
    if (length >= longest) break;
    head.push(part);
  }
  return { head: [], rest: parts };
}

/** The parts cut to about `max` characters, at a word, with an ellipsis when anything was left out. */
export function clipParts(parts: PreviewPart[], max: number): PreviewPart[] {
  const out: PreviewPart[] = [];
  let left = max;
  for (const part of parts) {
    if (part.text.length <= left) {
      out.push(part);
      left -= part.text.length;
      continue;
    }
    if (!part.blank) {
      const cut = part.text.slice(0, left).replace(/\s+\S*$/, '');
      if (cut) out.push({ text: cut });
    }
    out.push({ text: '…' });
    return out;
  }
  return out;
}

/** A prompt's own text cut to about `max` characters at a word, never inside a blank, with an ellipsis. */
export function clipBody(body: string, max: number): string {
  const text = body.trim();
  if (text.length <= max) return text;
  let cut = text.slice(0, max);
  const open = cut.lastIndexOf('{{');
  if (open > cut.lastIndexOf('}}')) cut = cut.slice(0, open);
  return cut.replace(/\s+\S*$/, '').trimEnd() + '…';
}
