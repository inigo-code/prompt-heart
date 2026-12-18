// Premium: your prompts as a PDF book. A cover, a contents page, then a section for each category on its own paper,
// each prompt as a card. Made on the phone (expo-print) and shared like an export; nothing leaves the phone otherwise.
import { paperFor } from '@/lib/paper';
import { PLACEHOLDER, blankInline, parseBlank } from '@/lib/templates';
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
    out += b.fallback && b.kind !== 'choice' && b.kind !== 'optional' ? `<span class="mark">${esc(b.fallback)}</span>` : `<span class="blank">${esc(blankInline(b.label))}</span>`;
    last = m.index + m[0].length;
  }
  return out + inline(body.slice(last));
}
/** A prompt's text laid out for the page: list lines as bullets, headings in bold, the rest as printText gives it. */
const pageText = (body: string) =>
  printText(body)
    .replace(/^[-*] (?=\S)/gm, '• ')
    .replace(/^#{1,6} (.+)$/gm, '<b>$1</b>');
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

/** A category's 3D object (assets/3d), picked from its name; null when nothing fits. */
export function objectFor(name: string): string | null {
  const n = name.toLowerCase();
  const pick: [RegExp, string][] = [
    [/writ|blog|essay|story|copy|edit/, 'writing'],
    [/cod|dev|program|tech|software|debug/, 'coding'],
    [/research|science|paper|thesis|analy/, 'research'],
    [/market|social|seo|ads?\b|brand|content/, 'marketing'],
    [/business|work|sales|finance|startup|shop/, 'business'],
    [/career|job|interview|cv|resume/, 'career'],
    [/learn|study|school|teach|class|exam|language/, 'learning'],
    [/image|art|design|photo|draw|midjourney|picture/, 'image'],
    [/product|task|plan|organi|email|meeting|habit/, 'productivity'],
    [/prompt|\bai\b|gpt|claude|gemini|chat/, 'prompting'],
  ];
  return pick.find(([re]) => re.test(n))?.[1] ?? null;
}

/** A light wash of a paper, mixed with white, for the prompt cards inside a section. */
function wash(hex: string, keep = 0.32): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#F7F5EF';
  const v = parseInt(m[1], 16);
  const ch = (shift: number) => Math.round(((v >> shift) & 255) * keep + 255 * (1 - keep));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** Pictures for the book, as data: URIs: the app icon and the category objects by name. All optional. */
export type BookImages = { icon?: string; objects?: Partial<Record<string, string>> };

/** The author's patron badge for the cover: its word and colours, as the app draws it on ink. */
export type BookBadge = { name: string; color: string; ink: string; filled: boolean };

const SITE = 'heartapps.github.io/prompt-heart';

/**
 * fontCss: @font-face rules for 'Figtree' and 'Bricolage', so the book is set in the app's own type (system fonts
 * otherwise). The book: an ink cover with a fan of your category papers, a page on how to read the blanks, contents,
 * then for each category an opening page on its paper and its prompts as cards, and an ink back cover. A5, made by
 * the phone's own print engine (Chromium), whose named pages let the cover and openers go edge to edge.
 */
export function bookHtml({
  title,
  author,
  badge,
  sections,
  date = new Date(),
  fontCss = '',
  images = {},
}: {
  title: string;
  author?: string | null;
  badge?: BookBadge | null;
  sections: BookSection[];
  date?: Date;
  fontCss?: string;
  images?: BookImages;
}): string {
  const total = sections.reduce((n, s) => n + s.prompts.length, 0);
  const when = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const count = (n: number) => (n === 1 ? '1 prompt' : `${n} prompts`);
  const num = (i: number) => String(i + 1).padStart(2, '0');
  const icon = images.icon ? `<img class="icon" src="${images.icon}" alt="">` : '';
  const brand = (cls: string) => `<div class="${cls}">${icon}<span>Prompt Heart</span></div>`;

  // Who made it: the name, then the badge beside it. With a badge they get a line of their own above the count.
  const tag = badge
    ? `<span class="badge" style="color:${badge.ink};border-color:${badge.color};background:${badge.filled ? badge.color : 'transparent'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>${esc(badge.name)}</span>`
    : '';
  const by = badge ? `<div class="by">${author ? `<span>${esc(author)}</span>` : ''}${tag}</div>` : '';

  // The cover's fan: up to six papers as little prompt cards, tilted out from the middle.
  const fan = (sections.length ? sections : [{ paper: '#F7D774' } as BookSection]).slice(0, 6);
  const fanHtml = fan
    .map((s, i) => {
      const mid = (fan.length - 1) / 2;
      const a = (i - mid) * 9;
      const x = (i - mid) * 15;
      const y = Math.abs(i - mid) * 3.2;
      return `<div class="leaf" style="background:${s.paper};transform:translate(${x}mm,${y}mm) rotate(${a}deg)"><i></i><i></i><i class="short"></i></div>`;
    })
    .join('');

  const contents = sections
    .map(
      (s, i) => `<li><div class="crow"><span class="cnum" style="background:${s.paper}">${num(i)}</span><span class="cn">${esc(s.name)}</span><span class="cc">${count(s.prompts.length)}</span></div><p class="ctitles">${s.prompts
        .slice(0, 8)
        .map((p) => esc(p.title || 'Untitled'))
        .join(' · ')}${s.prompts.length > 8 ? ` · and ${s.prompts.length - 8} more` : ''}</p></li>`,
    )
    .join('');

  const body = sections
    .map((s, i) => {
      const obj = objectFor(s.name);
      const pic = obj && images.objects?.[obj] ? `<img class="obj" src="${images.objects[obj]}" alt="">` : '';
      const opener = `
  <section id="s${i}" class="opener full" style="background:${s.paper}">
    <div class="onum">${num(i)}</div>
    <h2>${esc(s.name)}</h2>
    <p class="ocount">${count(s.prompts.length)}</p>
    <ol class="olist">${s.prompts.map((p) => `<li>${esc(p.title || 'Untitled')}</li>`).join('')}</ol>
    ${pic}
  </section>`;
      const cards = s.prompts
        .map((p, j) => {
          const steps = p.steps?.length ? p.steps : null;
          const text = steps
            ? `<ol class="steps">${steps.map((st, k) => `<li><span class="sn">${k + 1}</span><div><b>${esc(st.title || `Step ${k + 1}`)}</b><p>${pageText(st.body)}</p></div></li>`).join('')}</ol>`
            : `<p>${pageText(p.body)}</p>`;
          const tags = p.tags.length ? `<div class="tags">${p.tags.map((t) => `<span>#${esc(t)}</span>`).join('')}</div>` : '';
          const kind = steps ? `A chain of ${steps.length} steps` : `${esc(s.name)} · ${j + 1} of ${s.prompts.length}`;
          return `<article style="background:${wash(s.paper)};border-color:${s.paper}"><div class="kick"><span class="dot" style="background:${s.paper}"></span>${kind}</div><h3>${esc(p.title || 'Untitled')}</h3>${text}${tags}</article>`;
        })
        .join('');
      return `${opener}\n  <div class="flow">${cards}</div>`;
    })
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${fontCss}
  @page { size: A5; margin: 15mm 13mm 16mm; }
  @page full { size: A5; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; }
  body { color: #111418; font: 10pt/1.55 Figtree, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', 'Noto Sans Tamil', sans-serif; }
  h1, h2, h3, .head { font-family: Bricolage, Figtree, sans-serif; font-weight: 800; }
  .full { page: full; width: 148mm; height: 209.6mm; overflow: hidden; position: relative; page-break-after: always; break-after: page; }
  .icon { width: 9mm; height: 9mm; border-radius: 2.4mm; }
  .brand { display: flex; align-items: center; gap: 2.6mm; font-family: Bricolage, Figtree, sans-serif; font-weight: 800; font-size: 11pt; }

  /* Cover */
  .cover { background: #16191D; color: #F7F5EF; padding: 14mm 13mm; display: flex; flex-direction: column; }
  .fanbox { flex: 1; display: flex; align-items: center; justify-content: center; position: relative; }
  .leaf { position: absolute; width: 36mm; height: 48mm; border-radius: 4mm; padding: 6mm 5mm; box-shadow: 0 3mm 6mm rgba(0,0,0,.35); }
  .leaf i { display: block; height: 2.2mm; border-radius: 1.1mm; background: rgba(17,20,24,.82); margin-bottom: 2.6mm; width: 70%; }
  .leaf i + i { background: rgba(17,20,24,.28); width: 88%; }
  .leaf i.short { width: 56%; }
  .cover h1 { font-size: 34pt; line-height: 1.02; letter-spacing: -0.03em; margin: 0 0 4mm; }
  .cover .meta { margin: 0; color: rgba(247,245,239,.68); font-weight: 600; font-size: 10pt; }
  .by { display: flex; flex-wrap: wrap; align-items: center; gap: 1.4mm 2.6mm; margin: 0 0 1.8mm; font-weight: 700; font-size: 11pt; }
  .badge { display: inline-flex; align-items: center; gap: 1.1mm; border: 0.3mm solid; border-radius: 1.4mm; padding: 0.5mm 2mm; font-weight: 700; font-size: 8.5pt; line-height: 1.4; }
  .badge svg { width: 3mm; height: 3mm; }
  .cover .rule { height: 0.4mm; width: 16mm; background: #C9A24A; border-radius: 1mm; margin: 0 0 5mm; }

  /* How to use */
  .how { page-break-after: always; break-after: page; }
  .how h2, .contents h2 { font-size: 21pt; letter-spacing: -0.02em; margin: 0 0 5mm; }
  .how p { margin: 0 0 3.4mm; font-size: 10.5pt; }
  .how .eg { border-radius: 4mm; background: #F3F1EA; padding: 4.5mm 5mm; margin: 5mm 0; font-size: 11pt; }
  .how .key { display: flex; gap: 4mm; margin-top: 2mm; color: #4A4F57; font-size: 9pt; font-weight: 600; }

  /* Contents */
  .contents { page-break-after: always; break-after: page; }
  .contents ol { list-style: none; padding: 0; margin: 0; }
  .contents li { padding: 3mm 0 3.2mm; border-bottom: 0.25mm solid #E4E2DC; break-inside: avoid; }
  .crow { display: flex; align-items: center; gap: 3mm; }
  .cnum { width: 8mm; height: 8mm; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 8pt; font-weight: 800; flex: none; }
  .cn { flex: 1; font-weight: 800; font-size: 11.5pt; }
  .cc { color: #6B7079; font-weight: 600; font-size: 9pt; }
  .ctitles { margin: 1.2mm 0 0 11mm; color: #6B7079; font-size: 8.5pt; line-height: 1.45; }

  /* A category's opening page */
  .opener { padding: 16mm 14mm; }
  .onum { font-family: Bricolage, Figtree, sans-serif; font-weight: 800; font-size: 64pt; line-height: 1; letter-spacing: -0.04em; color: rgba(17,20,24,.2); }
  .opener h2 { font-size: 30pt; line-height: 1.04; letter-spacing: -0.025em; margin: 3mm 0 1.5mm; max-width: 104mm; }
  .ocount { margin: 0 0 7mm; font-weight: 700; color: rgba(17,20,24,.62); }
  .olist { margin: 0; padding: 0; list-style: none; columns: 1; max-width: 84mm; }
  .olist li { padding: 1.5mm 0; border-top: 0.25mm solid rgba(17,20,24,.16); font-weight: 600; font-size: 9.5pt; }
  .obj { position: absolute; right: 8mm; bottom: 8mm; width: 46mm; height: 46mm; }

  /* Prompts */
  .flow { page-break-after: always; break-after: page; }
  article { border-radius: 4.5mm; border-left: 1.8mm solid; padding: 4.6mm 5mm 4.8mm; margin: 0 0 5mm; break-inside: avoid; }
  .kick { display: flex; align-items: center; gap: 1.8mm; font-size: 7.5pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(17,20,24,.55); margin-bottom: 1.6mm; }
  .kick .dot { width: 2.4mm; height: 2.4mm; border-radius: 50%; }
  article h3 { font-size: 13.5pt; line-height: 1.15; letter-spacing: -0.01em; margin: 0 0 2.2mm; }
  article p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .steps { list-style: none; margin: 0; padding: 0; }
  .steps li { display: flex; gap: 3mm; padding: 2.2mm 0; border-top: 0.25mm solid rgba(17,20,24,.12); }
  .steps li:first-child { border-top: 0; padding-top: 0.5mm; }
  .steps b { display: block; margin-bottom: 0.6mm; }
  .sn { flex: none; width: 5.4mm; height: 5.4mm; border-radius: 50%; background: #111418; color: #F7F5EF; font-size: 7.5pt; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; margin-top: 0.3mm; }
  .blank { font-weight: 700; text-decoration: underline; text-decoration-thickness: 0.35mm; text-underline-offset: 0.7mm; }
  .mark { font-weight: 700; background: #FFFFFF; border-radius: 1.2mm; padding: 0 0.8mm; box-shadow: 0 0 0 0.25mm rgba(17,20,24,.12); }
  .tags { margin-top: 2.6mm; display: flex; flex-wrap: wrap; gap: 1.6mm; }
  .tags span { font-size: 8pt; font-weight: 700; color: rgba(17,20,24,.62); background: rgba(255,255,255,.7); border-radius: 99mm; padding: 0.6mm 2.2mm; }

  /* Back cover */
  .back { background: #16191D; color: #F7F5EF; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20mm; page-break-after: auto; break-after: auto; }
  .back .icon { width: 18mm; height: 18mm; border-radius: 4.6mm; margin-bottom: 5mm; }
  .back .head { font-size: 18pt; margin: 0 0 2mm; }
  .back p { margin: 0; color: rgba(247,245,239,.68); font-weight: 600; max-width: 90mm; }
  .back p.head { color: #F7F5EF; font-weight: 800; letter-spacing: -0.02em; }
  .back .site { margin-top: 6mm; color: #F7F5EF; font-weight: 700; border: 0.35mm solid rgba(247,245,239,.3); border-radius: 99mm; padding: 1.6mm 4.5mm; }
  </style></head><body>
  <div class="cover full">
    ${brand('brand')}
    <div class="fanbox">${fanHtml}</div>
    <div><div class="rule"></div><h1>${esc(title)}</h1>${by}<p class="meta">${author && !badge ? `${esc(author)} · ` : ''}${count(total)} · ${esc(when)}</p></div>
  </div>
  <div class="how">
    <h2>How to use this book</h2>
    <p>Every prompt here is ready to paste into an AI app such as ChatGPT, Claude or Gemini.</p>
    <p>Underlined words are blanks: put your own words in their place before you paste. Words on a white mark are a default that works as it is, or that you can change.</p>
    <div class="eg">Write a <span class="mark">friendly</span> email to <span class="blank">my landlord</span> about <span class="blank">the boiler</span>.</div>
    <div class="key"><span><span class="blank">underlined</span> fill this in</span><span><span class="mark">marked</span> a default</span></div>
    <p style="margin-top:6mm">In Prompt Heart the blanks fill themselves in as you type, and a chain copies one step at a time.</p>
  </div>
  <div class="contents"><h2>Contents</h2><ol>${contents}</ol></div>
  ${body}
  <div class="back full">${icon}<p class="head">Made with Prompt Heart</p><p>Save your best prompts, fill the blanks and copy them in one tap. Free on Android.</p><span class="site">${SITE}</span></div>
</body></html>`;
}
