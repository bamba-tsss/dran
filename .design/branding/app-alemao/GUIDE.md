# Dran: voice and look

One page. If a new screen breaks a rule here, the screen is wrong. (Look changed on 2026-12-30: cards with people, not dots.)

## What Dran is

A strict, calm trainer for people stuck in the middle of German. Du bist dran: it is your turn. It tells you what to do now, and it only counts what you really did.

## How it talks

1. Say what to do or what happened. One or two short sentences, facts first.
2. German first: the app's own words at B1 or below, the exercises at the person's level per skill. Portuguese is one tap away.
3. No praise for showing up. "Der Tag zählt." is enough.
4. No guilt, no begging, no countdown to losing something.
5. No grammar talk and no reasons why. Show a sentence instead.
6. No exclamation marks in the app.
7. When something breaks, say what broke and what to do.

## The card

- One card per screen, one message on it, at most one dark button. If a screen needs a second message, it is a second screen.
- One picture per card, never two. Air around it. No lines, lists or badges on a card. The report, the corrections and the settings are the exceptions: they are pages to read.
- What is not built yet is not shown.
- Heute says what to do. Wörter holds the tools (new word, Karteikarten, list, settings). Jahr holds the collection.

## The game

50 week cards for 2027. Five word days in a week win that week's card: a scene and a short sentence to use. A week not won shows a pale print of its picture and its number; nobody comments on a missed one. This week's card stands on top of the Jahr page in full color, with one bar per word day. A day counts when the words and that day's unit are both done. Without a Claude key, or once the week's five units are finished, the words alone decide (ten flash cards when none was due).

## The week

One topic a week, chosen from three suggestions or typed in. Five units, one a day at most: hear or read a text, then use it (talk, message, retell in 3/2/1 minutes, debate, opinion). Heute shows the day as three bars: words, understand, use. Listening comes before the text. Corrections come only at the end, at most three, as "Du: … / natural version". The first test and its monthly repeat stand in front of the day's work and can be put off until tomorrow. The test says which of its four parts is running. After the questions on a text, words the learner did not know can be tapped: they turn ink with white letters and go to the cards. A talk left halfway goes on where it stopped. The report shows counts next to last week's, with no verdict.

## Colors

| Name | Value | Use |
|---|---|---|
| Paper | #FFFDF8 | The page |
| Ink | #1F1C1A | Text, the one big button |
| Soft ink | #645D57 | Secondary text, on paper, empty or white |
| White | #FFFFFF | Buttons, panels and inputs on a card |
| Dark red | #9B1C2A | Error text, and real mistakes in the person's German (crossed out). Never for a correct but unusual sentence |
| Empty | #EFEAE1 | Weeks not won (with a pale print), plain parts |
| Yellow | #FFD56B | Do this now |
| Sky | #A2D2F4 | Questions, rest |
| Mint | #A8E0BD | New, and "known" |
| Rose | #F8C5D6 | Results, and "not known" |

Text on color is always ink, errors are dark red. On the Jahr page the four colors only take turns.

## Letters

Libre Caslon Condensed Medium for titles and German to be learned. Figtree for everything else. Both free (SIL OFL). The serif needs a line height of 1.32 times its size: Android cuts the g and y otherwise. Titles shrink until their longest word fits on one line.

## Pictures

People and one Dackel, flat color, a white circle behind them, a few thin ink lines. Briefs in `nano-banana/briefs.html`. Generated pictures go in with `app/scripts/add-art.py`; a new week picture also needs its name in `cards.ts` and `art.ts`; our own are drawn by `app/scripts/art.mjs`. No text inside pictures.

## Logo and icon

Der lange Dran: the name stands on the back of a very long Dackel (`logo/a-logo.svg`). Icon: his head with the red collar in front of the white circle on yellow (`logo/a-icon.svg`). Both and the app icons are drawn by `logo/logo.py`. No violet background: another German app uses a dachshund on violet. The full system for builders is in `patterns/`: `dran.yml` (values), `STYLE.md` (rules), `guidelines.html` (to look at).

## Progress is safe

A folder is chosen once; Dran saves there each time the app is left and keeps the last three files. Saying "saved" is only allowed after the file was read back.

## Not ours

No orange, no green with a bird (Duolingo). Never copy the characters or scenes of reference cards, only their simplicity.
