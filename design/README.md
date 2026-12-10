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

Waiting for Inigo's numbers.
