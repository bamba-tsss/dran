import { useEffect, useRef, useState } from 'react';
import { Feel } from './Feel';
import { Text, useWindowDimensions } from 'react-native';
import { needsWords } from './level';
import { Page, Steps, useBack } from './parts';
import { skillOf, UNITS, type Text as Story } from './plan';
import { Retell, Talk } from './Speak';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, s } from './ui';
import { Understand } from './Understand';
import { cardsWon, enough, PARTS, partsToday, perDay } from './week';
import { Write } from './Write';
import { CARDS } from './cards';
import { BigCard } from './YearTab';

/** The next piece of today's unit: understand the text, or use it. */
export function Unit({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  // Frozen, because finishing the unit already moves the week on to the next one.
  const [pack] = useState(app.pack);
  const [ended, setEnded] = useState(false);
  const [before] = useState(app.days.done.length);
  const [asking, setAsking] = useState<{ at: string; last: boolean } | null>(null);
  const [easier, setEasier] = useState<Story | null>(null);
  useEffect(() => { app.inUnit(true); return () => leave.current(); }, []);
  const leave = useRef(() => {});
  leave.current = () => app.inUnit(false);
  if (asking) return <Feel t={t} done={(f) => { if (f) app.felt(asking.at, f); setAsking(null); if (asking.last) setEnded(true); else close(); }} />;
  if (ended) return <End app={app} t={t} before={before} n={pack!.done.length} close={close} />;
  const unit = pack && UNITS[pack.done.length];
  if (!unit) return null;
  const story = easier ?? pack.texts[pack.done.length];
  if (!pack.half) return <Understand key={easier ? 'easier' : 'text'} easier={(x) => { app.putEasier(story, x); setEasier(x); }} app={app} t={t} story={story} mode={unit.mode} label={unit.mode === 'listen' ? t.stepListen : t.stepRead} close={close} done={(e) => {
    const at = app.halfDone(e);
    // A text that had to be made easier was too hard. No need to ask.
    if (at && !e.easier) setAsking({ at, last: false }); else close();
  }} />;
  const props = { app, t, close, done: () => { app.finishUnit(); setAsking({ at: app.log.at(-1)!.at, last: true }); } };
  const words = needsWords(app.level[skillOf(unit.task)]) ? story.words : undefined;
  if (unit.task === 'retell') return <Retell {...props} title={story.title} words={words} />;
  if (unit.task === 'talk' || unit.task === 'debate') return <Talk {...props} task={unit.task} opening={unit.task === 'talk' ? pack.talk : pack.debate} />;
  return <Write {...props} own={unit.task === 'opinion'} ask={unit.task === 'message' ? pack.message : pack.opinion} topic={pack.topic} words={words} />;
}

function End({ app, t, before, n, close }: { app: AppState; t: T; /** The parts done before this one. */ before: number; /** Which unit it was. */ n: number; close: () => void }) {
  const { width } = useWindowDimensions();
  const [prize, setPrize] = useState(false);
  const [bored, setBored] = useState(false);
  useBack(close);
  const now = new Date();
  const pace = app.settings.pace ?? 5;
  const all = app.days.done.length;
  const counted = all > before;
  const full = enough(app.days, pace, now);
  const card = Math.ceil(all / PARTS);
  const won = cardsWon(app.days) > Math.floor(before / PARTS);
  if (prize) return <BigCard n={cardsWon(app.days)} t={t} text={t.wonCard} act={t.finish} close={close} />;
  return (
    <>
      <Top right={counted && card <= CARDS.length ? t.dayDone(card, all - (card - 1) * PARTS) : undefined} />
      <Page color={c.rose} foot={<Btn kind="main" big label={won ? t.toCard : counted && full ? t.finish : t.next} onPress={won ? () => setPrize(true) : close} />}>
        <Art scene={counted ? 'lift' : 'week-18'} pop={counted} />
        <Title max={52} width={width - 64}>{!counted ? t.stillWords(app.leftToday()) : full ? t.todayTitle : t.partTitle}</Title>
        {counted ? null : <><Text style={[s.p, s.mid]}>{t.thenCounts}</Text><Steps steps={stages(t, n, false, true, true)} /></>}
        {counted && !full ? <Text style={[s.p, s.mid]}>{t.partsToday(perDay(pace) - partsToday(app.days, now))}</Text> : null}
        {bored ? <Text style={[s.p, s.mid]}>{t.boredOk}</Text> : <Btn kind="quiet" label={t.bored} onPress={() => { app.bored(); setBored(true); }} />}
      </Page>
    </>
  );
}
/** The text of today's unit, once more. */
export function Reread({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const [pack] = useState(app.pack);
  const story = pack?.texts[pack.done.length - (pack.half ? 0 : 1)];
  return story ? <Understand app={app} t={t} story={story} mode="listen" again close={close} done={close} /> : null;
}
/** The three stages of a part, the same wherever they are shown. `busy`: the unit goes before the words that are left. */
export const stages = (t: T, n: number, words: boolean, understood: boolean, used: boolean, busy = false) => {
  const now = !understood && (busy || words) ? 1 : understood && !used ? 2 : words ? 3 : 0;
  return [t.stepWords, UNITS[Math.min(n, UNITS.length - 1)].mode === 'read' ? t.stepRead : t.stepListen, unitSkill(n) === 'write' ? t.stepWrite : t.stepSpeak]
    .map((label, i) => ({ label, done: [words, understood, used][i], now: now === i }));
};
export const unitSkill = (n: number) => skillOf(UNITS[Math.min(n, UNITS.length - 1)].task);
