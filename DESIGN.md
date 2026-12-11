# Prompt Heart: design

**The look: Playful colour blocks.** It was chosen on 2026-12-11 from Inigo's picks. The drawn screens are in
`design/fresh/a.html`, and why each rule exists is in `design/README.md`. These rules lead the code: change them
here first, then in `src/lib/theme.ts`.

## The idea in one line

Every prompt is a card in its folder's colour, blanks look like marker strokes, and the tilted stack and the smiling
note come from the icon.

## Colour

| Token | Day | Night | Used for |
| --- | --- | --- | --- |
| `bg` | Paper #F4F3EE | Ink #111418 | Screens |
| `card` | #FFFFFF | #1C2026 | Cards with no folder, search, chips, sheets |
| `text` | Ink #111418 | #F2F3F4 | Text |
| `accent` | #3DB48A (mint) | #7FD8B4 (mint) | Your own things: copy, the "Copied!" sticker, your activity |
| `primary` / `primaryText` | Ink / mint | Mint / ink | The one main button on a screen, and the + button |
| `mark` / `markInk` | Mint #BFEBD8 / ink | Mint / ink | A filled blank's marker stroke on plain surfaces |

- **Paper colours** (`PAPER`): butter #F7D774, coral #F6A488, rose #F5B5C8, lilac #CDBDF5, sky #9DC8F6,
  aqua #9FDCDF, lime #D5EB80 and stone #D9D8D2. A folder's colour picks the nearest paper (`paperFor`), and that
  paper is the card. A paper card looks the same by day and by night, and its text is always ink.
- On paper, a filled blank's marker stroke is white.
- Mint is never a paper colour, so mint always means "the app" or "yours".
- Purple is only lilac paper, never the accent: purple on black is what most prompt apps look like.
- The folder's own strong colour is still used for small dots in chips and labels.
- Screens never hold a colour of their own. They read the theme (`useTheme()`, `paperFor`, `paperTheme`).

## Type

- **Bricolage Grotesque** (700, 800) for screen titles, card titles and big numbers: `fonts.head`.
- **Figtree** (400 to 700) for everything else. It is the default in `AppText`, so screens set only `fontWeight`.
- Both fonts are free (SIL OFL). They load at start-up with `useFonts`, so they also arrive over the air.
- Text grows with the phone's setting up to 1.3x (`MAX_FONT_SCALE`).
- Sizes come from `font` in the theme. The headline steps are `display` 34 and `largeTitle` 30.

## Shapes

- Radii: chips and buttons are pills, list cards 22, pinned cards 26, sheets 30 at the top, and the + button 22.
- No hairline borders on paper cards; colour does the separating. Plain cards keep a hairline at night only.

## The parts

- **Home:** a greeting line with the sync, profile and settings buttons; a big "Your prompts" title; the search pill;
  filter chips; the Open row of AI apps; the pinned stack; then the list.
- **The pinned stack:** up to three pinned prompts as a tilted stack, like the cards in the icon. Swipe the top card
  sideways to send it to the back. Tap it to open it, or tap its round button to copy. With more than three pinned,
  the stack still shuffles through all of them.
- **Prompt cards:** paper colour from the folder, a title in Bricolage, two or three lines of the prompt with its blanks
  shown as marks, and a round ink copy button.
- **A prompt (read view):** the whole screen takes the folder's paper. The main button says "Fill the blanks" when
  the prompt has blanks, and "Copy prompt" when it doesn't. The edit view keeps the plain background.
- **Fill the blanks:** one blank at a time, with a step bar you can tap to jump between blanks, a big field, and a
  preview on the prompt's paper that fills in as you type. "Copy as is" and "Next blank" sit under it; on the last
  blank, Next becomes "Copy prompt".
- **Copied:** a mint "Copied!" sticker with the note, tilted, popping in over the screen. Other messages keep the
  plain toast.
- **Empty Home:** the note, "Your first prompt goes here", a primary "Write a prompt" button and "Browse the library".

## The companion

The note from the icon (`assets/android-icon-foreground.png`), flat and in its own colours. It appears only on the
"Copied!" sticker, on the empty Home and in onboarding. It never talks and has no name on screen.

## Motion

- **The marker swipe:** a blank's mark grows in from the left when you type its first letter (about 220 ms).
- **The shuffle:** the top pinned card follows the finger, tilts, and springs to the back of the stack. A light haptic
  tick goes with each card.
- **The sticker:** "Copied!" pops in from a small, more tilted size with a spring.
- With reduced motion on, all three become a plain fade.

## Voice

Short and friendly, a little playful, no tech words. "Good morning", "Your prompts", "Fill the blanks",
"Next blank", "Copy as is", "Copied!", "Your first prompt goes here".

## Checks before calling a screen done

Day and night, at 100% and the largest text size, with the demo data (`store/graphics/source/seed.mjs`). Proof
shots go next to the board as `design/fresh/a-built*.png`.
