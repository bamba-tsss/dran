<p align="center">
  <img src="docs/logo.png" alt="Dran: the name stands on the back of a very long dachshund" width="480">
</p>

<p align="center">
  <b>An Android app for people stuck in the middle of German.</b><br>
  One topic a week. You hear it, read it, talk about it and write about it.
</p>

*Du bist dran* means "it is your turn". *Dranbleiben* means "to keep at it".

Dran is for people around B1 who understand a fair amount and still cannot say it. It is strict: it tells
you what to do now, and a day only counts when the work is done. There are no grammar lessons, no ads, no
account and no server. You bring your own Claude key.

It adapts. Listening, reading, speaking and writing each have their own level, worked out on the phone from
your results and one tap after each exercise. Texts, voice speed, talks and tasks follow it, in small steps.

![Ten screens: today, choosing a topic, listening, questions, reading, talking, retelling, natural versions, weekly report](docs/screens.png)

<sub>Screenshots come from a preview with made-up data.</sub>

## What it does

- **Today** shows one card with one thing to do. A day is words, then a text, then using it.
- **One topic a week**, picked from three suggestions or your own. Five texts, five ways to use them: a voice
  talk, a message, retelling in 3, 2 and 1 minutes, a debate, an opinion.
- **Your own words.** Heard one on the street? Type it or say it, misspelled is fine. Claude adds the meaning,
  the article and a sentence. You can also tap the words you did not know in any text you have read.
- **Flash cards and daily training** share one memory, with spaced repetition ([FSRS](https://github.com/open-spaced-repetition/ts-fsrs)).
- **No red pen.** At the end you see at most three sentences the way a German speaker would say them.
- **A first test**, with speaking and writing again every 30 days, so you can compare yourself with yourself.
- **A weekly report** with counts next to last week's. The code counts, the AI does not praise.
- **50 week cards for 2027.** Five finished days win the week's card.

<p align="center"><img src="docs/jahr.png" alt="The year page: week cards, won in color and not yet won as pale prints" width="560"></p>

The app speaks German, or Portuguese for the interface and the translations. Other languages are not built yet.

## Your data

- Words, texts, results and recordings stay on your phone.
- Your Claude key is kept in Android's secure storage and is never part of a backup.
- Claude gets your words, your texts and what you said **as text**. Your voice is turned into text by Android's
  own speech recognition and is not sent to Claude.
- Backup: choose a folder once, and Dran saves a file there each time you leave the app. It keeps the last three.
  That file holds your learning data in plain text, so choose the folder with that in mind.

## What it costs

The app is free. Claude is billed to your own key. You set a monthly limit in the app (US$ 5 at the start), and
it stops asking Claude when the limit is reached. Topics, texts and corrections use Claude Opus 5.6, talks and
word lookups use Claude Haiku 5.5. Voices and speech recognition are Android's own and free.

Without a key you still have your words, the flash cards and the first test, but no weekly topic, no corrections
and no word meanings from Claude.

## Build it yourself

There is no ready-made download yet. You need Node 22 or newer, JDK 17 and the Android SDK.

```bash
git clone https://github.com/bamba-tsss/dran.git
cd dran/app
npm install
npx expo run:android --variant release
```

Speaking needs German speech recognition on the phone itself. If Dran does not hear you, download German in the
phone's settings for on-device speech recognition.

To publish your own updates over the internet, put your Expo account into `app/app.local.json` (git ignores it):

```json
{
  "slug": "your-project",
  "owner": "your-expo-account",
  "extra": { "eas": { "projectId": "..." } },
  "updates": { "url": "https://u.expo.dev/..." }
}
```

Checks:

```bash
npm test
npm run typecheck
```

## Where things are

| Path | What |
|---|---|
| `app/src/plan.ts`, `week.ts`, `memory.ts` | The rules: units, days, weeks, words. No screens, covered by tests |
| `app/src/teach.ts` | Everything Claude is asked, and how its answers are checked |
| `app/src/useApp.ts` | Ties data, Claude and screens together |
| `app/src/strings.ts` | All texts of the app, German and Portuguese |
| `app/assets/art` | The pictures. New ones go in with `app/scripts/add-art.py` |
| `.design/branding/app-alemao` | Voice, look and logo. Start with [GUIDE.md](.design/branding/app-alemao/GUIDE.md); rules for screens are in [STYLE.md](.design/branding/app-alemao/patterns/STYLE.md) |

## State

Young: used by one person so far. Tested on one phone and one emulator (Android 16). Phones
differ in their German voices, so yours may sound different.

## License

Code: [MIT](LICENSE). Fonts: Libre Caslon Condensed and Figtree, both SIL Open Font License, texts in
`app/assets/fonts`. Most pictures were made with an AI image generator from our own descriptions, the rest are drawn by
code. Dran is not connected to Anthropic, Google or the Goethe-Institut.
