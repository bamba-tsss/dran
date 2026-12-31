# Style

## Brand: Dran
**Style:** illustrated cards | **Generated:** 2026-12-30

> Rules for whoever builds a screen. Values are in [dran.yml](./dran.yml), and come from the app's code. To see it all, open [guidelines.html](./guidelines.html). What the app does and why is in [GUIDE.md](../GUIDE.md).

React Native, Android first, light only. Use the tokens in `app/src/ui.tsx` (`c`, `font`, `s`) and the parts there and in `parts.tsx` before making a new one.

## Intensity

| Dial | Value | Meaning |
|------|-------|---------|
| Variance | 3 | The same card every time; color and picture change |
| Motion | 2 | One small pop when a card is won |
| Density | 2 | One message, lots of air |

## Philosophy

A German teacher who gets to know you, with an illustrated deck of cards. *Du bist dran*: it is your turn, and it is about you. What a card says comes from this person: their topic, their sentence, their number. Each screen is one card you could hold in your hand: a flat color, one absurd person, a few words. The pictures are playful; the German is taken seriously. Fun, not childish.

## Voice

The position, the voice and the tone for each moment are in [GUIDE.md](../GUIDE.md). For whoever writes a line on a screen:

1. About the person, not the app: "Diese Wörter haben dir gefehlt" (You were missing these words). Always "du".
2. Use what the app has: their sentence, their word, their number. If it has nothing, ask; do not pretend.
3. Compare them only with themselves.
4. What happened or what comes next, in one or two short sentences. "Der Teil zählt." (The part counts.) is enough; no praise for showing up.
5. No guilt, no begging, no countdown to losing something.
6. No grammar talk and no reasons why. Show the sentence instead.
7. German first, at B1 or below, and as people talk: Perfekt, not "sah" (see "Which German" in GUIDE.md). Every text also exists in English and Portuguese (`strings.ts`).
8. No exclamation marks.
9. When something breaks, say what broke and what to do: "Die letzte Sicherung hat nicht geklappt. Wähle den Ordner noch einmal." (The last backup did not work. Choose the folder again.)
10. Only claim what the app has checked or really knows. "Gespeichert" (saved) comes after the file was read back.

## Color

| Token | Value | Means | Ink on it |
|---|---|---|---|
| `bg` Paper | #FFFDF8 | The page | 16.67 |
| `card` White | #FFFFFF | Plain buttons, inputs and panels on a color | 16.95 |
| `empty` Empty | #EFEAE1 | Weeks not won, settings, plain buttons on paper or white | 14.14 |
| `yellow` Yellow | #FFD56B | Do this now; "almost" | 12.09 |
| `sky` Sky | #A2D2F4 | Questions, rest, the microphone is on | 10.54 |
| `mint` Mint | #A8E0BD | New: words, a text to hear, a talk; right, known | 11.35 |
| `rose` Rose | #F8C5D6 | Results and corrections; wrong, not known | 11.26 |
| `ink` Ink | #1F1C1A | Text and the one big button (white text on it: 16.95) | |
| `soft` Soft ink | #645D57 | Secondary text on paper (6.37), white (6.47) or empty (5.40) | |
| `bad` Dark red | #9B1C2A | Only words that say something broke (5.04 or more on every surface) | |

- Text on yellow, sky, mint and rose is ink or dark red. White there is unreadable (1.40 to 1.61), and soft ink falls below 4.5 on all but yellow.
- A color never speaks alone: a word says the same.
- In the year collection the four colors take turns and mean nothing.

## Type

| Role | Letters | Size / line |
|---|---|---|
| Title | Libre Caslon Condensed Medium | up to 60, line 1.32, tracking -0.012em |
| German to learn | Libre Caslon Condensed Medium | 26/35, line at least 1.32 |
| Heading on a scrolling page | Libre Caslon Condensed Medium | 26/35 |
| Long text to read | Figtree Regular | 20/31 |
| Everything else | Figtree Regular | 17/24 |
| Secondary | Figtree Regular | 16/22 |
| Buttons | Figtree SemiBold | big 20/26, small 16/21 |

- **The serif needs a line height of 1.32 times its size or more.** Below that, Android cuts off g and y.
- A title shrinks until its longest word fits on one line, never below 16. Use `Title`, or `fitWord` for other places. Never break a German word.
- Test every new size with g y ä ö ü ß and a long compound.
- Let text grow with the phone's setting. Titles stop at 1.15, buttons at 1.5; the small cards in the album do not grow.

## Patterns

### Card
| Property | Rule |
|----------|------|
| content | one message, at most one picture, one thing to do; a second message is a second screen |
| order | picture, title, one line of text, day bars, button |
| border, shadow | none |
| radius | 30 full card, 28 on a scrolling page, 22 white panel, 18 small card |
| background | one flat color |
| padding, gap | 18 and 14; on a scrolling page 20 and 12 |
| above it | a tab has `TabTop`: name, one fact, the face; every other page has `Top`: "‹ Zurück" on the left, one fact on the right |

Report, corrections and settings may hold more than one block. In the report and corrections, details sit in white panels.

### Button (primary)
| Property | Rule |
|----------|------|
| background | ink; at most one on a screen, none when the day is done |
| text | white, a verb or two words |
| size | at least 64 high, radius 32, full width |
| not ready | 40 percent opacity (contrast 2.50 on paper), so the screen must make clear what is missing |

### Button (secondary)
| Property | Rule |
|----------|------|
| background | white on a color; empty on paper or white; none for "Heute nicht" (not today) |
| text | ink |
| size | at least 48 high, radius 24; choices use the big size |

### Input
| Property | Rule |
|----------|------|
| border | 1.5 ink; none for the large writing field |
| radius | 18; 22 for the large writing field |
| background | white, at least 54 high, text 18, hint in soft ink |

### Answers and words
| Part | Rule |
|----------|------|
| question | after the tap, the right answer turns mint and a wrong choice turns rose |
| "Weiß ich nicht" | the last choice under every question, quiet; after the tap it turns white, never rose, and the right answer turns mint |
| slider | line 10 high, dot 40, touch area 64 high; steps of ten. White dot in the middle until the first touch, then ink with the number in the serif above |
| flash card | three equal buttons: Nicht gewusst (rose), Fast (yellow), Gewusst (mint) |
| tapped word | ink with white letters |
| correction | "Du: …" in soft ink, the natural version in the serif; at most four |

### Bars
Height 10, radius 5. Ink is done, white is not. Three for the stages of a part, each with its word: a finished one has a ✓ after the word, the current one is SemiBold. A finished stage never goes back to white that day. Use `stages` in `Unit.tsx`, so that they are the same on Heute and on the last page of a part with words left. Five for the card, with the parts left in words.

### Album card
| State | Look |
|----------|------|
| the next one, on top | full color, picture, sentence, five bars |
| won | its color, picture and sentence; opens large |
| not won | empty, pale print (`assets/art/off/`), number in soft ink; no comment |
| the next one, in the grid | like not won, plus a 3 ink line, number in ink |

Three in a row, gap 10, width to height 0.72. The last two share a row.

### Badge
None. A fact goes in the line above the card.

### Navigation
Five words, no icons, size 16: Heute, Reden, Texte, Wörter, Ziel. 60 high. The current one is ink, SemiBold, with a 3 ink line; the others are soft ink. Hidden while something is being done, there on every page to look at. No word is marked on "Du" and what opens from it.

The face (40 round, 48 to tap, `assets/art/you.png`) stands in the same corner on all five tabs and leads to "Du": notes, weak points, the week, the pace, settings. The reminder is the first card of the settings: the time large in the serif on white, the weekdays as buttons, ink when chosen.

### Layout
| Property | Rule |
|----------|------|
| archetype | **single card** |
| page sides | 14 |
| touch target | at least 48 |
| surfaces | flat color on paper |

## Pictures

- People and one dachshund. Flat color, crisp edges, a few thin ink lines, one uneven white circle behind the scene, a few small white stars.
- One clear action, readable at the size of a small card.
- No text, gradient, shadow or frame inside a picture.
- Picture colors: ink, white, #DC3F4A, #2C62C9, #12675E, #E86A92, #A68BE0, #8D422B. They stay inside pictures.
- A picture is decoration for a screen reader: hide it, and let the words say the same.
- Square, clear background, saved with `app/scripts/add-art.py`, which also makes the pale print. A new one needs its name in `cards.ts` and `art.ts`.
- Never copy characters or scenes from other cards.

### Cast

| Name | Shape | Always |
|---|---|---|
| Mila | tall bean | coral pink, high bun, blue coat, long red scarf |
| Jonas | ball | blue, short beard, red hat, white shirt with a red stripe |
| Ama | wide triangle | dark teal, cloud of black curls, white sweater with red stripes |
| Kim | small rectangle | lilac, black bob, round glasses, red dungarees |
| The Dackel | absurdly long | rust brown, dark ears, red collar |

Others appear only as all-black figures.

## Logo

- The dachshund curls into a small d. Files in `../logo/dog/`; which one goes where is in the table in [GUIDE.md](../GUIDE.md#logo-and-icon).
- `dog.svg` (outline) is the logo and the app icon, at every size. One color only where it is forced, with thicker lines below 108 px (`dog-ink-48.svg`) and below 48 px (`dog-ink-24.svg`). `mascot.svg` is the full illustration: big only, from about 200 px, with the name close (`mascot-above.svg`, `mascot-beside.svg`). He is on yellow, paper or sky; on ink his black ear and outline disappear. His light, shade, grain and floor shadow are the one exception to flat color.
- The dog is never the first letter of the name. Left of the name he only sits on his yellow tile; without it he stands above the name or to its right.
- The name in the logo is `word.svg`, always small. Do not set it in Caslon or Figtree. In sentences: Dran.
- Contrast of the logo's brown (#9E4924): 4.36 on yellow, 6.02 on paper, 2.77 on ink. So never straight on ink; use the tile or the white version.
- Clear space: a quarter of the tile. Do not redraw, recolor, turn, mirror or stretch it.
- Never on violet: another German app has a dachshund there.
- `../logo/dog/trace.py` turned the owner's pictures into `shapes.json`; `cut_mascot.py` cuts the mascot, which stays the original picture and is never traced, out of its background; `build.py` makes every file from it. With `CHROME` set also the PNGs, with `APP=1` it puts the icons into the app.

## Constraints

### Never
- Two pictures, two messages or two dark buttons on one card
- Shadows, gradients, textures, gloss, confetti
- Badges, streaks, or a comment on a break
- A comparison with other people
- A text that would fit anybody, where the app knows better
- A screen, tab or button for something that is not built yet
- Orange as a brand color, or green with a bird

### Always
- Ink on color
- Numbers counted by the app, without a verdict
- One obvious next step
- The phone's reduced motion setting respected

## Effects

| Moment | What happens |
|---------|-------------|
| Press | `press-shrink`: scale 0.97, at once |
| Card won or opened | `card-pop`: the picture grows from 0.8 to 1 in 420 ms, `Easing.out(Easing.back(2))`; nothing with reduced motion |
| Hover | none |
| Focus | the phone's own; on a web page a 3px ink outline |

## Bold bets

1. **The whole screen is one colored card.** No header, no feed, no dashboard.
2. **A huge condensed serif for German.** The sentence is the largest thing after the picture.
3. **Absurd people, dry words.** The picture may be silly, the text never is.
4. **Fifty pictures as the only reward.** No points and no streaks.

## Related

- [dran.yml](./dran.yml): values
- [guidelines.html](./guidelines.html): to look at
