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
| `accent` | #7FD8B4 (mint) | #7FD8B4 (mint) | Your own things: copy, the "Copied!" sticker, your activity, with ink on it |
| `accentInk` | #18714F (mint) | #7FD8B4 (mint) | The accent as text, and as thin lines (switches, bars, borders), where the soft fill would be too pale |
| `primary` / `primaryText` | Ink / mint | Mint / ink | The one main button on a screen, and the + button |
| `mark` / `markInk` | Mint #BFEBD8 / ink | Mint / ink | A filled blank's marker stroke on plain surfaces |

- **Paper colours** (`PAPER`): butter #F7D774, coral #F6A488, rose #F5B5C8, lilac #CDBDF5, sky #9DC8F6,
  aqua #9FDCDF, lime #D5EB80 and stone #D9D8D2. A folder's colour picks the nearest paper (`paperFor`), and that
  paper is the card. A paper card looks the same by day and by night, and its text is always ink.
- On paper, a filled blank's marker stroke is white.
- Mint is never a paper colour, so mint always means "the app" or "yours".
- **The accent picker** (Settings) has four soft colours in the family of the logo's mint, each the same by day and
  at night with ink on top: Mint #7FD8B4 (the default), Amber #F2B84B, Sky #78A6FF and Rose #F2849F. Sky and Rose are
  a step stronger than the sky and rose papers so "yours" still stands apart. Green and Violet were dropped on
  2026-12-12 (green was nearly mint; violet is the stock AI-app look); anyone on them moves to Mint once.
- **Paper sets** (Premium, Settings → Papers and app icon): Playful (the papers above), Chalk, Riso and Midnight
  (`PAPER_SETS`). Each set has the same eight papers in the same hues, so a folder lands on the same family in every
  set. Every paper passes 4.5:1 for ink (a test checks), and none is mint. Screens never name a hex: they use
  `paperFor`, `paper('butter')` or `paperChoices()`, which follow the set in use. Without Premium, Playful is used and
  the choice is kept.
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

- **Home:** the app icon and a greeting line with the sync, profile and settings buttons; a big "Your prompts" title;
  the search pill; filter chips, led by the Library shortcut (a soft accent fill with an accent edge and three 3D books,
  so it is easy to find but never looks like a chosen filter); the Open in row, where each AI app is a chip with its badge and its name; the pinned
  stack; then the list.
- **The pinned stack:** up to three pinned prompts as a tilted stack, like the cards in the icon. Swipe the top card
  sideways to send it to the back. Tap it to open it, or tap its round button to copy. With more than three pinned,
  the stack still shuffles through all of them. "Pinned" carries the count, since only the top card shows in full.
- **Prompt cards:** paper colour from the folder, a title in Bricolage, two or three lines of the prompt with its blanks
  shown as marks, and a round ink copy button.
- **A prompt (read view):** the whole screen takes the folder's paper. The main button says "Fill the blanks" when
  the prompt has blanks, and "Copy prompt" when it doesn't. The edit view keeps the plain background.
- **Fill the blanks:** one blank at a time, with a step bar you can tap to jump between blanks, a big field, and a
  preview on the prompt's paper that fills in as you type. Above the field, "Left empty, it's 5" (or "it stays a
  blank"). "Copy as is" and "Next blank" sit under it; on the last blank, Next becomes "Copy prompt", or "Copy (2
  blanks left)" while some are still empty.
- **Copied:** a mint "Copied!" sticker with the note, tilted, popping in over the screen. Other messages keep the
  plain toast.
- **Nothing matches** (Home and library): the magnifier, then the words.
- **Empty Home:** the note, "Your first prompt goes here", a line that also says you can share text in from any
  app, a primary "Write a prompt" button and "Browse the library".
- **Library:** the search pill, the folder chips, the folder tiles (each with its 3D object), then every prompt. Well down the list, a solid
  "Back to top" button with an up arrow fades in at the bottom right, filled like the + button on Home (ink with an
  accent arrow by day, the accent at night). The list leaves room below the last card
  so the button never covers it. It doesn't show at the top or on a short list, such as one folder.
- **Profile:** copies on the wide accent tile (with how many prompts, and how many have blanks), then active days in
  the last year and the most days in a row on paper tiles.

- **Premium extras** (drawn from the board at `Heart Apps/Tools/expo/premium/board/prompt-heart-extras`). Each
  extra shows a small gold mark and opens the Premium screen until it's bought; builds without Premium show none of it.
  - *Smarter blanks:* a choice is a row of chips, a number a stepper, a date has quick picks (Today, Tomorrow, Next
    Monday), an optional line is a switch; answers you've used come back as "Saved answers". The blank maker sheet adds
    one from the format bar.
  - *Chains:* a timeline of numbered dots (ink with a tick when copied). The open step is a card with its text and a
    bulb note to yourself; the main button reads "Copy step 2". Steps are edited as cards with a number, title, text
    and note.
  - *Compare versions:* Before and Now pickers, then Changes/Before/Now. The prompt sits on its paper with new words
    on the white marker and removed words struck through in the muted ink. Each change is a row with a round put-back
    button.
  - *Smart categories:* rules read as one sentence with pills in it ("Prompts in Work or Writing, copied 3 or more
    times"), with a live count and paper previews. In the list they carry a folder-star icon and the rule as a
    subtitle. Sub-categories sit indented under their parent with a turn-arrow.
  - *Share as a link:* a sheet with the paper preview, the short link and Copy, "Show my name" and "Link is on"
    switches. Opened links show the prompts as cards with Copy, and "Save to my prompts" (free).
  - *Packs:* in the library, one big cover for the newest pack ("New in December", title in Bricolage, its 3D object on
    the right), then tiles, each on its own paper with its object. A pack screen has the cover and its prompts.
  - *Cards:* always the whole prompt, never a headline or a clipped part: category pill, title, every word (all the
    steps of a chain, numbered), tags and "Shared by", with the patron badge beside the name when "Show my badge" is on (off until asked). The card is tilted 1.2° on a Paper or Ink ground with a soft
    shadow, with the note in its corner; long prompts set smaller (18, 16, 14) instead of being cut. Under the card,
    always, the app's strip: the icon, "Prompt Heart", the site address and "Free app".
  - *The book:* A5, edge to edge. An ink cover with the app's mark, a fan of the category papers as little prompt
    cards, a gold rule and the title (with the author and, when asked, their patron badge); a page on how to read the blanks; contents; then for each category an opening
    page on its paper (big number, name, its prompts, its 3D object) and its prompts as cards on a light wash of the
    paper; an ink back cover with the app's address.
  - *Packs:* the power packs lead, a row to swipe with one for each AI (its badge, a 3D object, its name) and one for
    any AI; then the job packs. A power prompt uses what that AI alone does well, has a one-line tip (what to switch on
    or attach, or why it works) and opens in its AI. Every prompt is our own writing, with at least one blank.
  - *Welcome:* when a purchase goes through, a full screen: the gold seal drops in and lands, one gold ring spreads,
    papers fall; then the thank-you and "Start here" (packs, papers, the book, a smart category). Badges and chais
    get the same screen with their own words.
  - *Widgets:* the Category widget is the category's paper with ink rows; Quick copy is a grid of small paper cards on
    the widget's card colour. A Premium widget without Premium is a quiet paper card that opens Premium.
  - *Papers and icons:* each set is a row with a fan of five tilted leaves; app icons are the note on ink, butter,
    coral and lilac, with a ring on the chosen one.

## The companion

The note from the icon, in its own colours and, since 2026-12-18, solid: three thick cards with raised ink marks
(`assets/3d/note*.webp`). The icon itself stays flat. The note appears only on the "Copied!" sticker, on the empty Home
and in onboarding. On those last two you can turn it with a finger and it swings back. It never talks and has no name on
screen, and it is the only thing in the app with a face.

## 3D objects

- One small solid object for each library category (picture, tick, briefcase, megaphone, pencil, terminal, magnifier,
  graduation cap, badge, sparkle), plus a bin for the empty Trash and the gold seal on the Premium welcome (the only
  gold object). They sit on the category's paper, never in a box.
- They are all shot in one studio (`Heart Apps/Tools/expo/prompt-heart-3d`): soft matte material, rounded edges, one key
  light from the upper left, a soft shadow falling to the lower right. Their colours come from the papers, ink and mint.
- They mark a place or an empty screen. They never replace a button's icon (the Library
  shortcut on Home is the one exception, Inigo 2026-12-18), never repeat down a list, and never carry
  meaning that the words beside them don't. Screen readers skip them.

## Motion

- **The marker swipe:** a blank's mark grows in from the left when you type its first letter (about 220 ms).
- **The shuffle:** the top pinned card follows the finger and turns in depth as it goes, while the cards under it rise
  into the next place, so the one you're about to get is already there when you let go. The Shuffle button makes the
  same move. A light haptic tick goes with each card.
- **The sticker:** "Copied!" pops in from a small, more tilted size with a spring, and the note swings round to face you.
- **The note:** swings round once when it appears, and turns under your finger.
- **The objects:** settle in one after another the first time the library opens, and lift a little while their tile is
  pressed. Nothing loops and nothing moves on its own after it has arrived.
- **The welcome:** the seal falls in on a spring with a little give, the ring spreads once as it lands (with a
  success haptic), and papers in the app's colours are thrown up and fall with a flutter. It plays once.
- With reduced motion on, all of these become a plain fade, and the note doesn't turn.

## Voice

Short and friendly, a little playful, no tech words. "Good morning", "Your prompts", "Fill the blanks",
"Next blank", "Copy as is", "Copied!", "Your first prompt goes here".

## Checks before calling a screen done

Day and night, at 100% and the largest text size, with the demo data (`store/graphics/source/seed.mjs`). Proof
shots go next to the board as `design/fresh/a-built*.png`.

Then the rule from Inigo's Playbook, section 3: put the screen before and after the change side by side and go down
everything it had (each element and action, empty, long and many, day and night, big text). Anything lost, harder to
read, smaller to tap or less clear is fixed first, or the change is dropped. The first audit is in
`design/README.md`, "Audit (2026-12-12)".
