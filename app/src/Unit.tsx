import { useState } from 'react';
import { Text, useWindowDimensions } from 'react-native';
import { Page, useBack } from './parts';
import { skillOf, UNITS } from './plan';
import { Retell, Talk } from './Speak';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, s } from './ui';
import { Understand } from './Understand';
import { dayKey, daysThisWeek, weekOf, WORD_DAYS } from './week';
import { Write } from './Write';
import { BigCard } from './YearTab';

/** The next piece of today's unit: understand the text, or use it. */
export function Unit({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  // Frozen, because finishing the unit already moves the week on to the next one.
  const [pack] = useState(app.pack);
  const [ended, setEnded] = useState(false);
  const [before] = useState(app.days.done.length);
  if (ended) return <End app={app} t={t} counted={app.days.done.length > before} close={close} />;
  const unit = pack && UNITS[pack.done.length];
  if (!unit) return null;
  const story = pack.texts[pack.done.length];
  if (!pack.half) return <Understand app={app} t={t} story={story} mode={unit.mode} label={unit.mode === 'listen' ? t.stepListen : t.stepRead} close={close} done={(e) => { app.halfDone(e); close(); }} />;
  const props = { app, t, close, done: () => { app.finishUnit(); setEnded(true); } };
  if (unit.task === 'retell') return <Retell {...props} title={story.title} />;
  if (unit.task === 'talk' || unit.task === 'debate') return <Talk {...props} task={unit.task} opening={unit.task === 'talk' ? pack.talk : pack.debate} />;
  return <Write {...props} ask={unit.task === 'message' ? pack.message : pack.opinion} topic={pack.topic} />;
}

function End({ app, t, counted, close }: { app: AppState; t: T; counted: boolean; close: () => void }) {
  const { width } = useWindowDimensions();
  const [prize, setPrize] = useState(false);
  const [bored, setBored] = useState(false);
  useBack(close);
  const now = new Date();
  const days = daysThisWeek(app.days, now);
  const week = weekOf(now);
  const day = app.days.done.includes(dayKey(now));
  const won = counted && days === WORD_DAYS && week > 0;
  if (prize) return <BigCard n={week} t={t} text={t.wonCard} act={t.finish} close={close} />;
  return (
    <>
      <Top left={week ? `${t.weekNo} ${week}` : t.startsOn} right={day ? t.dayDone(Math.min(WORD_DAYS, days)) : undefined} />
      <Page color={c.rose} foot={<Btn kind="main" big label={won ? t.toCard : day ? t.finish : t.next} onPress={won ? () => setPrize(true) : close} />}>
        <Art scene={day ? 'lift' : 'week-18'} pop={day} />
        <Title max={52} width={width - 64}>{day ? t.todayTitle : t.stillWords}</Title>
        {bored ? <Text style={[s.p, s.mid]}>{t.boredOk}</Text> : <Btn kind="quiet" label={t.bored} onPress={() => { app.bored(); setBored(true); }} />}
      </Page>
    </>
  );
}
export const unitSkill = (n: number) => skillOf(UNITS[Math.min(n, UNITS.length - 1)].task);
