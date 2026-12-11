# Prompt Heart: finding its look

Done the Heart Apps way, step by step, as written in Story Heart's `design/finding-a-look.md`.

## The problem, in one line

Prompt Heart looks like any dark notes app: grey cards, round pills and a mint button, with nothing on screen that
says "a prompt that works".

Every round is checked against that line.

## Where things are

| What | Where |
| --- | --- |
| The numbered board (step 2) | `board/index.html` (open it in a browser), pictures in `board/img/`, full size in `board/full/` |
| Every reference gathered (step 1) | `board/refs.json`: about 390, with source, link and image address for each |
| The look drawn as Prompt Heart's own screens (step 5) | `fresh/a.html` (open it in a browser), rendered to `fresh/a.png` |

The pictures are other designers' and companies' work, kept for reference only, so `board/img/` and `board/full/`
stay out of git (`design/.gitignore`). On another computer, `refs.json` has every image address to fetch them again.

## Round 1 (2026-12-10): the board

Sources: Dribbble (search and tag pages, 260 shots, 152 of the app's kind), Google Play (31 prompt, notes, snippet and
AI-writing apps, about 230 screenshots, read without signing in), Uizze (12 screens). Mobbin was not connected.
Threads was not used (it needs Inigo's own sign-in).

What the field looks like: Play's prompt apps nearly all share one look (purple or blue on black, stock cards, photo
grids for image prompts). The ones that stand apart are the Claude app (cream, serif, photographs) and Sudowrite
(paper and ink). PromptDeck (card 6) is the closest app to Prompt Heart in what it does, with cream paper and
highlighted blanks, so whatever we choose must not land on its look.

| Numbers | Look |
| --- | --- |
| 1–9 | Paper and ink |
| 10–18 | Dark and moody |
| 19–27 | Colour blocks |
| 28–36 | Playful and friendly |

## Round 1 (2026-12-11): the picks

Inigo picked 24: 4, 6, 9, 12, 13, 14, 16, 18, 19–27, 28, 31–36. Every Colour blocks card made it, most of Playful
did, only three from Paper and ink, and the most graphic of the Dark ones.

Read against the eight traits (more than 12 of 24 makes it a rule):

| Trait | What the picks share | Count | So |
| --- | --- | --- | --- |
| Colour blocks | Whole cards or screens in one flat colour: 9, 12, 19–28, 31, 33 | 14 | Rule: every prompt card is a block of colour |
| Imagery | Drawn things, not photos: illustration, characters, 3D objects (4, 16, 18, 21, 25, 26, 28, 31–36) | 14 | Rule: no photos, made imagery only |
| Type | Big, heavy sans headlines (12, 19–23, 25, 26, 28, 31–33, 36) | 13 | Rule: big bold headlines |
| Controls | Pill chips for filters, solid dark pill buttons (6, 12, 13, 19–22, 24–26, 31, 32) | 13 | Rule: pills, with ink as the main button |
| Colour temperature | Light paper base in 15, dark in 9; warm accents (orange, red, terracotta, butter) in 10 | 15 / 10 | Light and dark both; warm card colours |
| Mood | Friendly, confident, a bit of fun: nearly all | 20 | Rule: playful, never childish |
| Companion | A character with a face: 18, 26, 28, 31, 33, 34, 36 | 7 | Option: taken, but from the icon |
| Layout | A hero card on top of Home (9, 12, 13, 18, 23, 28, 31) | 7 | Option: taken, as the pinned stack |
| Highlighted words | Marker or highlight on text: 6, 21, 25, 32 | 4 | Signature: the marker swipe on blanks |
| Odd ones | Dot-matrix type and dials (16), the orb (18) | 1–2 | Left out |

Purple shows up in 9 picks, but purple on black is what nearly every Play prompt app already looks like, so it is one
card colour (lilac) and never the accent.

**The look: Playful colour blocks.**

What it breaks in the current design (there is no DESIGN.md yet; this is `src/lib/theme.ts` and the store pictures):

- Grey cards become coloured cards. Each folder colour becomes the card's paper, kept the same by day and by night,
  with ink text on it. Today a folder colour is only a dot.
- One colour family becomes eight: ink, paper, mint, and six card colours (butter, coral, sky, lime, lilac, rose).
- The night background moves from brown-black (#121110) to the icon's ink (#111418).
- The small system-font title becomes a big headline in Bricolage Grotesque, with Figtree for the rest.
- Blanks stop being plain `{{text}}` and become marker swipes; empty ones are dashed.
- The pinned shelf becomes a tilted stack, like the cards in the icon.
- The accent picker (mint, amber, blue, green, rose, violet) no longer fits: card colours do that job now. To decide
  at build time: drop it, or keep it for the FAB and the copy button only.

How it stays clear of PromptDeck (card 6), which also highlights blanks: theirs is a straight yellow highlight on cream
paper; ours is a skewed marker on coloured cards, with dashed empty blanks and mint for anything that's yours.

The six decisions:

1. **Accent:** mint from the icon, on ink. Folder colours are the card paper and never the accent.
2. **Hero on Home:** your pinned prompts as a tilted stack, like the icon. Swipe to shuffle, tap to copy.
3. **Material:** coloured paper cards with marker swipes on the blanks.
4. **Companion:** the icon's own smiling note, flat and in its colours. It shows up only for "Copied", on empty screens
   and in onboarding. The icon stays as it is.
5. **Motion:** the marker swipes in as you fill a blank; the stack shuffles with a small toss and a haptic tick.
6. **Voice:** short and friendly, a little playful, no tech words. "Your prompts", "Fill the blanks", "Copied!",
   "Paste it in", "Your first prompt goes here".

Screens drawn in `fresh/a.html`: Home by day and by night, a prompt, Fill the blanks, Copied, Library, Profile and the
empty Home. Demo prompts are from `store/graphics/source/seed.mjs`.

Inigo said: build it.

## Round 1 (2026-12-11): built

The rules are in `../DESIGN.md`. Proof shots, from the phone-sized web preview with the demo prompts:
`fresh/a-built.png` (day), `fresh/a-built-2.png` (night) and `fresh/a-built-3.png` (a 317-wide phone, standing in for
large text).

What was built:

- Tokens in `src/lib/theme.ts`, with the folder papers in `src/lib/paper.ts` (each folder colour maps to the nearest of
  eight papers; greys go to stone). Bricolage Grotesque for heads and Figtree for the rest, loaded at start.
- Home: a greeting, a big "Your prompts", Open in stickers, the pinned stack (swipe or tap Shuffle, with a haptic tick),
  prompt cards on their folder's paper with marked blanks, and an empty Home with the note and two buttons.
- A prompt: the read view sits on its folder's paper, with one big button, "Fill the blanks" (or "Copy prompt").
- Fill the blanks: one blank at a time, steps you can tap, a mint stroke as you type, and a live preview of what you'll
  copy.
- Copied: a sticker with the note and a tilted "Copied!" pill.
- Library: a bento of the ten categories on their papers, then every prompt on its category's paper.
- Profile: the numbers in big tiles (copies, active days, most days in a row).

Where the build differs from `fresh/a.html`:

- "Copied" is a sticker toast, not a full "Paste it in" sheet, so a copy never needs an extra tap.
- The library keeps its category chips above the bento, so a category is still one tap away after you scroll.
- The accent picker stays. It now colours the + button, the copy buttons and the chosen chip at night; folder papers
  never change with it.
- Blanks are a flat mint mark, not a skewed marker, and empty blanks are underlined, not dashed. Both read better at
  small sizes and on every paper.
- The note shows on Copied and on the empty Home, not yet in onboarding.

Not checked: a real phone (the local debug build stops at the Windows path limit), TalkBack, the shuffle swipe by finger
(the Shuffle button was tested), and Android below 10, which gets only the regular weight of each font.

Waiting for Inigo: ship it, or change something first?
