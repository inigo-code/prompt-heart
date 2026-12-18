// Premium: your prompts as a PDF book. A cover, a contents page, then a section for each category on its own paper,
// each prompt as a card. Made on the phone (expo-print) and shared like an export; nothing leaves the phone otherwise.
import { paperFor } from '@/lib/paper';
import { PLACEHOLDER, parseBlank } from '@/lib/templates';
import type { Folder, Prompt } from '@/store/types';

/** `key` is the category's id, or null for prompts with none. */
export type BookSection = { key: string | null; name: string; paper: string; prompts: Prompt[] };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A prompt's text for print: blanks as underlined labels (or their default on a marker), bold kept, the rest plain. */
export function printText(body: string): string {
  let out = '';
  let last = 0;
  for (const m of body.matchAll(PLACEHOLDER)) {
    out += inline(body.slice(last, m.index));
    const b = parseBlank(m[1], m[2]);
    out += b.fallback && b.kind !== 'choice' && b.kind !== 'optional' ? `<span class="mark">${esc(b.fallback)}</span>` : `<span class="blank">${esc(b.label.toLowerCase())}</span>`;
    last = m.index + m[0].length;
  }
  return out + inline(body.slice(last));
}
const inline = (s: string) => esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');

/** The book's sections: categories in your order (sub-categories after their parent), then prompts with none. */
export function bookSections(prompts: Prompt[], folders: Folder[], only?: Set<string | null>): BookSection[] {
  const live = prompts.filter((p) => !p.deletedAt);
  const sections: BookSection[] = [];
  for (const f of folders) {
    if (f.deletedAt || f.rules || (only && !only.has(f.id))) continue;
    const list = live.filter((p) => p.folderId === f.id);
    if (list.length) sections.push({ key: f.id, name: f.name, paper: paperFor(f.color), prompts: list });
  }
  const loose = live.filter((p) => !p.folderId || !folders.some((f) => f.id === p.folderId && !f.deletedAt));
  if (loose.length && (!only || only.has(null))) sections.push({ key: null, name: 'Uncategorised', paper: paperFor(''), prompts: loose });
  return sections;
}

/** fontCss: @font-face rules for 'Figtree' and 'Bricolage', so the book is set in the app's own type (system fonts otherwise). */
export function bookHtml({ title, author, sections, date = new Date(), fontCss = '' }: { title: string; author?: string | null; sections: BookSection[]; date?: Date; fontCss?: string }): string {
  const total = sections.reduce((n, s) => n + s.prompts.length, 0);
  const when = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const contents = sections
    .map((s) => `<li><span class="dot" style="background:${s.paper}"></span><span class="cn">${esc(s.name)}</span><span class="cc">${s.prompts.length}</span></li>`)
    .join('');
  const body = sections
    .map(
      (s, i) => `
  <section id="s${i}">
    <header class="band" style="background:${s.paper}"><span>${String(i + 1).padStart(2, '0')}</span><h2>${esc(s.name)}</h2><em>${s.prompts.length === 1 ? '1 prompt' : `${s.prompts.length} prompts`}</em></header>
    ${s.prompts
      .map((p) => {
        const steps = p.steps?.length ? p.steps : null;
        const text = steps
          ? `<ol class="steps">${steps.map((st) => `<li><b>${esc(st.title)}</b><p>${printText(st.body)}</p></li>`).join('')}</ol>`
          : `<p>${printText(p.body)}</p>`;
        const tags = p.tags.length ? `<div class="tags">${p.tags.map((t) => `#${esc(t)}`).join('  ')}</div>` : '';
        return `<article style="border-color:${s.paper}"><h3>${esc(p.title || 'Untitled')}</h3>${text}${tags}</article>`;
      })
      .join('')}
  </section>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${fontCss}
  @page { size: A5; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #111418; font: 10.5pt/1.55 Figtree, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Tamil', sans-serif; }
  .cover { height: 176mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
  .cover .fan { display: flex; gap: 0; margin-top: 10mm; }
  .cover .fan i { width: 22mm; height: 30mm; border-radius: 4mm; margin-right: -7mm; box-shadow: 0 2mm 4mm rgba(17,20,24,.18); }
  .cover h1, .contents h2, section h2 { font-family: Bricolage, Figtree, sans-serif; }
  .cover h1 { font-size: 34pt; line-height: 1.02; letter-spacing: -0.03em; font-weight: 800; margin: 0 0 4mm; }
  .cover p { margin: 0; color: #4a4f57; font-weight: 600; }
  .contents { page-break-after: always; }
  .contents h2, section h2 { font-size: 20pt; letter-spacing: -0.02em; margin: 0; font-weight: 800; }
  .contents ol { list-style: none; padding: 0; margin: 8mm 0 0; }
  .contents li { display: flex; align-items: center; gap: 3mm; padding: 2.6mm 0; border-bottom: 0.3mm solid #e4e2dc; font-weight: 700; }
  .contents .dot { width: 4mm; height: 4mm; border-radius: 50%; flex: none; }
  .contents .cn { flex: 1; }
  .contents .cc { color: #6b7079; font-weight: 600; }
  section { page-break-before: always; }
  .band { border-radius: 5mm; padding: 6mm 6mm 5mm; margin-bottom: 5mm; }
  .band span { font-weight: 800; font-size: 9pt; opacity: .6; }
  .band em { font-style: normal; font-weight: 600; font-size: 9pt; opacity: .7; }
  article { border-left: 1.6mm solid; padding: 0 0 0 4mm; margin: 0 0 6mm; break-inside: avoid; }
  article h3 { font-size: 12pt; margin: 0 0 1.5mm; font-weight: 800; }
  article p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .steps { margin: 0; padding-left: 5mm; }
  .steps li { margin-bottom: 2mm; }
  .blank { font-weight: 700; text-decoration: underline; text-underline-offset: 0.6mm; }
  .mark { font-weight: 700; background: #D9F1E6; border-radius: 1mm; padding: 0 0.6mm; }
  .tags { margin-top: 1.5mm; color: #6b7079; font-size: 9pt; font-weight: 600; }
  </style></head><body>
  <div class="cover">
    <div class="fan">${sections
      .slice(0, 6)
      .map((s, i) => `<i style="background:${s.paper};transform:rotate(${(i - 2) * 6}deg)"></i>`)
      .join('')}</div>
    <div><h1>${esc(title)}</h1><p>${author ? `${esc(author)} · ` : ''}${total === 1 ? '1 prompt' : `${total} prompts`} · ${esc(when)}</p><p style="margin-top:2mm;color:#8a8f98">Made with Prompt Heart</p></div>
  </div>
  <div class="contents"><h2>Contents</h2><ol>${contents}</ol></div>
  ${body}
</body></html>`;
}
