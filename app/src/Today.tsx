import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import type { Scene } from './cards';
import { freeQueue, todayQueue, type Step } from './memory';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, TabTop, c, s } from './ui';
import { Steps } from './parts';
import { placeOf, testDue, UNITS, unitsOn } from './plan';
import { unitSkill } from './Unit';
import { dayKey, enough, PARTS, partsThisWeek, partsToday, place, weekAt, weekOf } from './week';

export type Go = 'topic' | 'unit' | 'reread' | 'test' | 'report' | 'meet';

/** One card that says what to do now, and one button that starts it. */
export function Today({ app, t, begin, toWords, toTexts, go }: { app: AppState; t: T; go: (page: Go) => void; begin: (steps: Step[], free: boolean) => void; toWords: () => void; toTexts: () => void }) {
  const { width, height } = useWindowDimensions();
  const now = new Date();
  const { reviews, fresh } = todayQueue(app.words, now);
  const due = [...reviews, ...fresh];
  const cards = freeQueue(app.words, 'mixed', now);
  const week = weekOf(now);
  const pace = app.settings.pace ?? 5;
  const rest = enough(app.days, pace, now);
  const { card, parts, over } = place(app.days);
  const { pack } = app;
  // A unit whose words are still left, or the last one of a day that is over.
  const ended = !!pack?.done.length && !pack.half && (unitsOn(pack, dayKey(now)) > partsToday(app.days, now) || (rest && pack.done.at(-1) === dayKey(now)));
  const needsTopic = !pack || pack.done.length >= UNITS.length;
  const next = needsTopic ? 0 : pack.done.length;
  // A piece left halfway says so.
  const kept = Object.keys(app.settings.places ?? {});
  const task = UNITS[next].task;
  const talking = !!pack && !!app.settings.talk?.unit.startsWith(`${pack.week}/${next}/`);
  const open = !!pack && !needsTopic && (!pack.half ? kept.includes(placeOf('text', pack.texts[next].title))
    : task === 'retell' ? kept.includes(placeOf('retell', pack.texts[next].title))
    : task === 'message' || task === 'opinion' ? kept.includes(placeOf('write', pack[task])) : talking);
  // An extra one that was already started comes before the one that is finished.
  const unitDone = ended && !open;
  const at = unitDone && pack ? pack.done.length - 1 : next;
  const skill = unitSkill(at);
  const unit = { label: open ? t.next : t.go, go: () => go('unit') };
  // A finished text can always be opened again, also after a wrong tap.
  const reread = pack && (pack.half || unitDone) ? { label: t.reread, go: () => go('reread') } : undefined;
  // Last week's report comes first in a new week, then the test, then the day's work.
  const news = week > 1 && (app.settings.reportSeen ?? 0) < week - 1 && (app.log.some((e) => !e.test && weekAt(e.at) === week - 1) || app.days.done.some((k) => weekAt(`${k}T12:00:00`) === week - 1));
  const test = app.settings.later === dayKey(now) ? null : testDue(app.log, now);
  const unsafe = app.log.length > 0 && (!app.settings.folder || app.settings.backupFailed) && app.settings.laterBackup !== dayKey(now);
  // Once, and never in the middle of an exercise.
  const stranger = !!app.apiKey && !app.me.met && !app.me.off && !open && !pack?.half && app.spent < app.settings.cap && app.settings.laterMeet !== dayKey(now);
  const flash = { label: t.cards, go: () => begin(cards, true) };
  const word = { label: t.newWord, go: toWords };
  const now_: { color: string; scene: Scene; title: string; text?: string; act: { label: string; go: () => void }; calm?: boolean; second?: { label: string; go: () => void }; plain?: boolean } =
    news ? { color: c.rose, scene: 'week-39', title: t.reportNew, text: t.reportText, act: { label: t.look, go: () => go('report') }, plain: true }
    : test ? { color: c.yellow, scene: test === 'first' ? 'week-11' : 'week-28', title: test === 'first' ? t.testTitle : t.testAgain, text: test === 'first' ? t.testText : t.testAgainText, act: { label: t.testStart, go: () => go('test') }, second: { label: t.later, go: () => app.putSettings({ later: dayKey(now) }) }, plain: true }
    : unsafe ? { color: c.sky, scene: 'week-18', title: t.safeTitle, text: app.settings.backupFailed ? t.backupLost : t.safeText, act: { label: t.backupFolder, go: () => { app.chooseFolder().catch(() => app.putSettings({ backupFailed: true })); } }, second: { label: t.later, go: () => app.putSettings({ laterBackup: dayKey(now) }) }, plain: true }
    : stranger ? { color: c.yellow, scene: 'week-43', title: t.meetTitle, text: t.meetText, act: { label: t.testStart, go: () => go('meet') }, second: { label: t.later, go: () => app.putSettings({ laterMeet: dayKey(now) }) }, plain: true }
    : pack?.half && !unitDone ? { color: c.yellow, scene: skill === 'write' ? 'week-24' : 'speak', title: skill === 'write' ? t.stepWrite : t.stepSpeak, text: pack.topic, act: unit, second: reread }
    // An exercise already started comes before the words, or it seems lost.
    : open && pack && app.task === 'open' ? { color: c.yellow, scene: UNITS[at].mode === 'read' ? 'read' : 'listen', title: pack.texts[at].title, text: pack.topic, act: unit }
    : due.length ? { color: c.yellow, scene: 'walk', title: t.dueTitle(due.length), act: { label: t.go, go: () => begin(due, false) }, second: reread }
    : app.writing ? { color: c.mint, scene: 'week-46', title: t.writingTitle, text: t.writingText, act: cards.length ? flash : word, calm: true }
    : rest ? { color: c.sky, scene: 'rest', title: t.doneToday, text: partsThisWeek(app.days, now) >= pace ? t.weekDone : t.tomorrow, calm: true,
      ...(app.task === 'open' ? { act: { label: t.goOn, go: () => go(needsTopic ? 'topic' : 'unit') }, second: { label: t.hearMore, go: toTexts } } : { act: { label: t.hearMore, go: toTexts }, second: reread }) }
    : app.task === 'open' ? (pack && !needsTopic ? { color: c.yellow, scene: UNITS[next].mode === 'read' ? 'read' : 'listen', title: pack.texts[next].title, text: pack.topic, act: unit }
      : { color: c.yellow, scene: 'week-17', title: t.topicTitle, text: app.packProblem || t.topicText, act: { label: t.choose, go: () => go('topic') } })
    : cards.length ? { color: c.mint, scene: 'read', title: t.openTitle, text: t.openText, act: flash, second: reread }
    : app.waiting ? { color: c.mint, scene: 'think', title: t.fillTitle, text: app.apiKey ? undefined : t.needKey, act: { label: t.words, go: toWords } }
    : app.words.length ? { color: c.mint, scene: 'listen', title: t.openTitle, text: t.nothingText, act: word }
    : { color: c.mint, scene: 'listen', title: t.firstTitle, text: t.firstText, act: word };
  return (
    <>
      <TabTop name={t.today} fact={over ? t.cardsOf(card, card) : rest ? t.dayDone(parts ? card : card - 1, parts || PARTS) : t.dayOf(card, parts + 1)} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.full, { backgroundColor: now_.color }]}>
        <Art scene={now_.scene} low={now_.scene === 'think'} />
        <Title max={height < 640 ? 40 : 60} width={width - 64}>{now_.title}</Title>
        {now_.text ? <Text style={[s.p, s.mid]}>{now_.text}</Text> : null}
        {!now_.plain && (unitDone || app.task === 'open' || app.writing) ? <Steps steps={[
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
