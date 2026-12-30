import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import type { Scene } from './cards';
import { freeQueue, todayQueue, type Step } from './memory';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, s } from './ui';
import { Steps } from './parts';
import { placeOf, testDue, UNITS } from './plan';
import { unitSkill } from './Unit';
import { dayKey, daysThisWeek, weekAt, weekOf, WORD_DAYS } from './week';

export type Go = 'topic' | 'unit' | 'reread' | 'test' | 'report';

/** One card that says what to do now, and one button that starts it. */
export function Today({ app, t, begin, toWords, go }: { app: AppState; t: T; go: (page: Go) => void; begin: (steps: Step[], free: boolean) => void; toWords: () => void }) {
  const { width, height } = useWindowDimensions();
  const now = new Date();
  const { reviews, fresh } = todayQueue(app.words, now);
  const due = [...reviews, ...fresh];
  const cards = freeQueue(app.words, 'mixed', now);
  const week = weekOf(now);
  const days = Math.min(WORD_DAYS, daysThisWeek(app.days, now));
  const done = app.days.done.includes(dayKey(now));
  const { pack } = app;
  const unitDone = !!pack?.done.includes(dayKey(now));
  const at = pack ? Math.min(UNITS.length - 1, pack.done.length - (unitDone ? 1 : 0)) : 0;
  const skill = unitSkill(at);
  // A piece left halfway says so.
  const kept = Object.keys(app.settings.places ?? {});
  const task = UNITS[at].task;
  const talking = !!pack && !!app.settings.talk?.unit.startsWith(`${pack.week}/${at}/`);
  const open = !!pack && !unitDone && (!pack.half ? kept.includes(placeOf('text', pack.texts[at].title))
    : task === 'retell' ? kept.includes(placeOf('retell', pack.texts[at].title))
    : task === 'message' || task === 'opinion' ? kept.includes(placeOf('write', pack[task])) : talking);
  const unit = { label: open ? t.next : t.go, go: () => go('unit') };
  // A finished text can always be opened again, also after a wrong tap.
  const reread = pack && (pack.half || unitDone) ? { label: t.reread, go: () => go('reread') } : undefined;
  // Last week's report comes first in a new week, then the test, then the day's work.
  const news = week > 1 && (app.settings.reportSeen ?? 0) < week - 1 && (app.log.some((e) => !e.test && weekAt(e.at) === week - 1) || app.days.done.some((k) => weekAt(`${k}T12:00:00`) === week - 1));
  const test = app.settings.later === dayKey(now) ? null : testDue(app.log, now);
  const unsafe = app.log.length > 0 && (!app.settings.folder || app.settings.backupFailed) && app.settings.laterBackup !== dayKey(now);
  const flash = { label: t.cards, go: () => begin(cards, true) };
  const word = { label: t.newWord, go: toWords };
  const now_: { color: string; scene: Scene; title: string; text?: string; act: { label: string; go: () => void }; calm?: boolean; second?: { label: string; go: () => void }; plain?: boolean } =
    news ? { color: c.rose, scene: 'week-39', title: t.reportNew, text: t.reportText, act: { label: t.look, go: () => go('report') }, plain: true }
    : test ? { color: c.yellow, scene: test === 'first' ? 'week-11' : 'week-28', title: test === 'first' ? t.testTitle : t.testAgain, text: test === 'first' ? t.testText : t.testAgainText, act: { label: t.testStart, go: () => go('test') }, second: { label: t.later, go: () => app.putSettings({ later: dayKey(now) }) }, plain: true }
    : unsafe ? { color: c.sky, scene: 'week-18', title: t.safeTitle, text: app.settings.backupFailed ? t.backupLost : t.safeText, act: { label: t.backupFolder, go: () => { app.chooseFolder().catch(() => app.putSettings({ backupFailed: true })); } }, second: { label: t.later, go: () => app.putSettings({ laterBackup: dayKey(now) }) }, plain: true }
    : pack?.half && !unitDone ? { color: c.yellow, scene: skill === 'write' ? 'week-24' : 'speak', title: skill === 'write' ? t.stepWrite : t.stepSpeak, text: pack.topic, act: unit, second: reread }
    // An exercise already started comes before the words, or it seems lost.
    : open && pack && app.task === 'open' ? { color: c.yellow, scene: UNITS[at].mode === 'read' ? 'read' : 'listen', title: pack.texts[at].title, text: pack.topic, act: unit }
    : due.length ? { color: c.yellow, scene: 'walk', title: t.dueTitle(due.length), act: { label: t.go, go: () => begin(due, false) }, second: reread }
    : app.writing ? { color: c.mint, scene: 'week-46', title: t.writingTitle, text: t.writingText, act: cards.length ? flash : word, calm: true }
    : app.task === 'open' ? (pack ? { color: c.yellow, scene: UNITS[at].mode === 'read' ? 'read' : 'listen', title: pack.texts[at].title, text: pack.topic, act: unit }
      : { color: c.yellow, scene: 'week-17', title: t.topicTitle, text: app.packProblem || t.topicText, act: { label: t.choose, go: () => go('topic') } })
    : done ? { color: c.sky, scene: 'rest', title: t.doneToday, text: week && days >= WORD_DAYS ? t.weekDone : t.tomorrow, act: cards.length ? flash : word, calm: true, second: reread }
    : cards.length ? { color: c.mint, scene: 'read', title: t.openTitle, text: t.openText, act: flash, second: reread }
    : app.waiting ? { color: c.mint, scene: 'think', title: t.fillTitle, text: app.apiKey ? undefined : t.needKey, act: { label: t.words, go: toWords } }
    : app.words.length ? { color: c.mint, scene: 'listen', title: t.openTitle, text: t.nothingText, act: word }
    : { color: c.mint, scene: 'listen', title: t.firstTitle, text: t.firstText, act: word };
  return (
    <>
      <Top left={week ? `${t.weekNo} ${week}` : t.startsOn} right={done ? t.dayDone(days) : days >= WORD_DAYS ? t.daysFull : t.dayOf(days + 1, WORD_DAYS)} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.full, { backgroundColor: now_.color }]}>
        <Art scene={now_.scene} low={now_.scene === 'think'} />
        <Title max={height < 640 ? 40 : 60} width={width - 64}>{now_.title}</Title>
        {now_.text ? <Text style={[s.p, s.mid]}>{now_.text}</Text> : null}
        {!now_.plain && (pack ? pack.done.length < UNITS.length || unitDone : app.task === 'open' || app.writing) ? <Steps steps={[
          { label: t.stepWords, done: !due.length, now: !!due.length && !pack?.half && !open },
          { label: UNITS[at].mode === 'read' ? t.stepRead : t.stepListen, done: unitDone || !!pack?.half, now: (open || !due.length) && !unitDone && !pack?.half },
          { label: skill === 'write' ? t.stepWrite : t.stepSpeak, done: unitDone, now: !unitDone && !!pack?.half },
        ]} /> : <View style={{ height: 6 }} />}
        <Btn kind={now_.calm ? 'plain' : 'main'} big label={now_.act.label} onPress={now_.act.go} />
        {now_.second ? <Btn kind="quiet" label={now_.second.label} onPress={now_.second.go} /> : null}
      </ScrollView>
    </>
  );
}
