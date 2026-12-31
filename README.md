<p align="center">
  <img src="docs/logo.png" alt="dran: a very long dachshund curls into a small d, looking at his name" width="480">
</p>

<p align="center">
  <b>A German teacher who gets to know you.</b><br>
  An Android app that learns what you care about, what you can already say and what you keep missing.<br>
  Your texts, talks and corrections grow out of that.
</p>

The big language apps are made for everybody: the same topics and the same path, whatever you do. Dran is built
around one person: you. It remembers what you tell it, notices what goes wrong again and again, and changes as you do.
The teacher is an AI, Claude, and it says so.

- **Your topics.** Texts and talks come from your life and your interests, or from an article or song you bring.
- **Your level.** Listening, reading, speaking and writing each have their own. They move with your results.
- **Your gaps.** The mistakes that come back, and the words you had to say in English.
- **Your pace.** You choose how much, and see the month in which you finish.
- **Your progress.** You next to yourself: last week, the last test, the last time you got this wrong.

You acquire the language by using it. You hear, read, speak and write real German, and nobody explains grammar.
It is the German people talk: "ich hab sie gesehen", not "ich sah sie". Want the German of books? Name it as your topic, for
example "Ich will Kant lesen", or bring the text itself.
It is for people from A2 to C1, not for the very first words. No ads, no account and no server: you bring your own Claude key.

*Du bist dran* means "it is your turn". *Dranbleiben* means "to keep at it".

![Ten screens: welcome, first test result, today, choosing a topic, talking, a mistake and a missing word, what you are still practising, your texts, listening, what Dran knows about you](docs/screens.png)

<sub>Screenshots come from a preview with made-up data.</sub>

## How it gets to know you

- **A first talk.** Five questions: your life, what you like, what you need German for. Claude keeps short notes and adds
  to them after your talks. You can read, change and delete every note, or switch it off.
- **A first test** of about 20 minutes. The second text to hear and to read is harder or easier, depending on the first.
  Speaking and writing come again every 30 days, so you can compare yourself with yourself.
- **It remembers what goes wrong.** A mistake that comes back goes on a short list. Say it right on three different days,
  on your own, and it leaves the list. One tap starts a talk that gives you reasons to use it.
- **It hears what you are missing.** Say a word in English or your own language in the middle of a German sentence, and
  after the talk you see the German word for it, in your own sentence. Later talks and texts bring it back.
- **It asks instead of guessing.** After listening you say on a slider how much you understood, before any question. If it
  was little, it offers an easier version. Every question also takes "I don't know": you see the right answer, and Dran
  learns where you are lost.
- **It follows how you are doing.** Your results, what you say you understood and one tap after each exercise move your
  levels in small steps. Texts, voice speed, talks and tasks go with them.

## What you do with it

- **Today** shows one card with one thing to do. A part has three stages: words, then a text, then using it. A finished stage
  gets a ✓ and stays finished for the day. One more part is always there.
- **A topic of yours**, picked from three suggestions or typed in. Five texts, five ways to use them: a voice
  talk, a message, retelling in 3, 2 and 1 minutes, a debate, an opinion.
- **Talk whenever you want**, as long as you want: about anything, about something you watched, or to rehearse a phone
  call. Claude remembers in a sentence or two what your last talks were about, and you can delete that.
- **Bring real German.** Paste an article, a song or a message. It stays word for word; Claude adds three questions and
  five words, makes an easier version if you want one, and talks with you about it.
- **A reminder, if you want one.** Choose the time and the days that suit you. It names what comes next, and stays quiet
  once the day's part is done.
- **Long listening.** Ask for 5 or 10 minutes on any topic, on your level, or hear all finished texts one after the other.
- **Your own words.** Heard one on the street? Type it or say it, misspelled is fine. Claude adds the meaning,
  the article and a sentence. You can also tap the words you did not know in any text you have read; you practise
  those from the next day. Flash cards and
  daily training share one memory, with spaced repetition ([FSRS](https://github.com/open-spaced-repetition/ts-fsrs)).

## How you see yourself move

- **Corrections at the end**, never in the middle: at most four, wrong and right next to each other, no grammar words.
- **A weekly report** with your counts next to last week's. The code counts, the AI does not praise.
- **50 cards, at your pace.** Five finished parts win a card, on five days or on two. Choose one part a day, five or seven
  days a week, or two parts a day: the app shows the month in which you finish, counted from what is really left.

<p align="center"><img src="docs/jahr.png" alt="The goal page with the cards and the month in which you finish, and the choice of pace" width="560"></p>

The app itself speaks German, English or Portuguese. Words are translated into whatever first language you name.

## Your data

- Words, texts, results and recordings stay on your phone.
- Your Claude key is kept in Android's secure storage and is never part of a backup.
- Claude gets your words, your texts, the notes about you and what you said **as text**. It is told to note nothing about
  health, religion, politics or money, but check the notes yourself. Your voice is turned into text by Android's
  own speech recognition and is not sent to Claude. While you talk, the phone keeps the recording for a moment to hear it
  again in English and your first language, then deletes it. Only the recordings of the tests stay.
- Reminders are set by the phone itself. No server is involved, and restoring a backup does not change them.
- Backup: choose a folder once, and Dran saves a file there each time you leave the app. It keeps the last three.
  That file holds your learning data and the notes about you in plain text, so choose the folder with that in mind.

## What it costs

The app is free. Claude is billed to your own key. You set a monthly limit in the app (US$ 5 at the start), and
it stops asking Claude when the limit is reached. Topics, texts and corrections use Claude Opus 5.6, talks and
word lookups use Claude Haiku 5.5. Voices and speech recognition are Android's own and free.

Without a key you still have your words, the flash cards and the first test, but no topics and texts, no corrections
and no word meanings from Claude.

## Build it yourself

There is no ready-made download yet. You need Node 22 or newer, JDK 17 and the Android SDK.

```bash
git clone https://github.com/bamba-tsss/dran.git
cd dran/app
npm install
npx expo run:android --variant release
```

If the build hangs at `minifyReleaseWithR8`, Gradle needs more memory: set `org.gradle.jvmargs=-Xmx5g -XX:MaxMetaspaceSize=1g`
in `~/.gradle/gradle.properties`.

Speaking needs German speech recognition on the phone itself. If it is missing, Dran says so and offers to load it. You
can also download German in the phone's settings for on-device speech recognition. With the packages for English and your
first language, Dran also notices the words you say in those because the German one is missing. That needs Android 13.

No Android tools at hand? Fork the repository and run the workflow **Build the app** under Actions: it leaves an APK to
download. It is signed with the test key every Expo project shares, so it is fine for your own phone, not for a store.
The exact alarm permission in `app/app.json`, used for the reminder, is one Google Play allows only for alarm and calendar apps.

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
| `app/src/plan.ts`, `week.ts`, `memory.ts` | The rules: units, parts, cards, pace, words. No screens, covered by tests |
| `app/src/me.ts` | What the app knows about you: the notes, their rules, and what Claude is asked to note |
| `app/src/weak.ts` | Mistakes that come back, and when they count as mastered |
| `app/src/level.ts`, `startTest.ts` | The level per skill, what counts as spoken German, and the first test |
| `app/src/Welcome.tsx` | The first four cards a new person sees |
| `app/src/ears.ts`, `voice.ts` | Listening and speaking, and hearing a recording again in other languages |
| `app/src/remind.ts`, `notify.ts` | When to remind, and the reminder on the phone |
| `app/src/library.ts` | Pasted texts, long listening, and what is heard again |
| `app/src/teach.ts` | Everything Claude is asked, and how its answers are checked |
| `app/src/useApp.ts` | Ties data, Claude and screens together |
| `app/src/strings.ts` | All texts of the app in German, English and Portuguese |
| `app/assets/art` | The pictures. New ones go in with `app/scripts/add-art.py` |
| `.design/branding/app-alemao` | Voice, look and logo. Start with [GUIDE.md](.design/branding/app-alemao/GUIDE.md); rules for screens are in [STYLE.md](.design/branding/app-alemao/patterns/STYLE.md) |

## State

Young: used by one person so far. Tested on one phone and one emulator (Android 16). Phones
differ in their German voices, so yours may sound different.

## License

Code: [MIT](LICENSE). Fonts: Libre Caslon Condensed and Figtree, both SIL Open Font License, texts in
`app/assets/fonts`. Most pictures were made with an AI image generator from our own descriptions, the rest are drawn by
code. Dran is not connected to Anthropic, Google or the Goethe-Institut.
