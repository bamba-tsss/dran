import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { keepRecording } from './files';
import { TEST_AGE } from './level';
import { sameDay } from './memory';
import { LevelBars, Page, useBack } from './parts';
import { type Entry } from './plan';
import { Monologue } from './Speak';
import { harderNext, HEAR, HEAR_EASY, HEAR_HARD, READ, READ_EASY, READ_HARD, stepAfter } from './startTest';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, font, s } from './ui';
import { Understand } from './Understand';
import { WriteBox } from './Write';

const ALL = ['listen', 'read', 'speak', 'write'] as const;
const TEXTS = { listen: [HEAR, HEAR_EASY, HEAR_HARD], read: [READ, READ_EASY, READ_HARD] };

/** The four skills at the start, two texts each for hearing and reading; speaking and writing again every 30 days. */
export function Test({ app, t, again, close }: { app: AppState; t: T; again: boolean; close: () => void }) {
  const [ready, setReady] = useState('');
  const parts = again ? ALL.slice(2) : ALL;
  // What is already finished is not asked again, also after a break.
  const last = (k: Entry['kind']) => app.log.filter((e) => e.test && e.kind === k && (again ? sameDay(e.at, new Date()) : Date.now() - +new Date(e.at) < TEST_AGE)).at(-1);
  const step = parts.find((k) => { const e = last(k); return !e || ((k === 'listen' || k === 'read') && e.step === undefined); });
  const names = { listen: t.stepListen, read: t.stepRead, speak: t.stepSpeak, write: t.stepWrite };
  const save = async (e: Omit<Entry, 'at'>, uri?: string) => {
    const kept = uri ? await keepRecording(uri, `test-${Date.now()}.wav`) : undefined;
    app.addLog({ ...e, test: true, uri: kept });
    if (e.text) app.learn('test', `Learner, about their week: ${e.text}`);
  };
  if (!step) return <Result app={app} t={t} again={again} close={close} />;
  const label = t.part(names[step], parts.indexOf(step) + 1, parts.length);
  if (step === 'listen' || step === 'read') {
    const first = last(step);
    if (!first) return <Understand key={step} app={app} t={t} story={TEXTS[step][0]} mode={step} test label={label} done={save} close={close} />;
    const harder = harderNext(first.right);
    if (ready !== step) return <Second t={t} harder={harder} label={t.textOf(names[step], 2)} act={step === 'listen' ? t.hear : t.readNow} go={() => setReady(step)} close={close} />;
    return <Understand key={`${step}2`} app={app} t={t} story={TEXTS[step][harder ? 2 : 1]} mode={step} test label={t.textOf(names[step], 2)} done={(e) => save({ ...e, step: stepAfter(harder, e.right) })} close={close} />;
  }
  if (step === 'speak') return <Monologue t={t} label={label} ask={t.testSpeak} done={save} close={close} />;
  return <WriteBox app={app} t={t} part={label} ask={t.testWrite} label={t.finish} send={save} close={close} />;
}
/** Between the two texts: which way it goes now. */
function Second({ t, harder, label, act, go, close }: { t: T; harder: boolean; label: string; act: string; go: () => void; close: () => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  return (
    <>
      <Top back={t.back} onBack={close} right={label} />
      <Page color={c.yellow} foot={<Btn kind="main" big label={act} onPress={go} />}>
        <Art scene="week-44" />
        <Title max={54} width={width - 64}>{t.oneMore}</Title>
        <Text style={[s.p, s.mid]}>{harder ? t.harder : t.simpler}</Text>
      </Page>
    </>
  );
}
function Result({ app, t, again, close }: { app: AppState; t: T; again: boolean; close: () => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  const last = (k: Entry['kind']) => app.log.filter((e) => e.test && e.kind === k).at(-1);
  const first = (k: Entry['kind']) => app.log.find((e) => e.test && e.kind === k);
  const [speak, write] = [last('speak'), last('write')];
  // Without an answer from Claude there is no step yet, and the middle where everybody starts is not a result.
  const steps = [last('listen'), last('read'), speak, write].map((e, i) => ({ name: [t.stepListen, t.stepRead, t.stepSpeak, t.stepWrite][i], step: e?.step, wait: !!e?.text && app.measuring }));
  const rows = [[t.stepSpeak, first('speak')?.wpm, speak?.wpm, t.perMin], [t.stepWrite, first('write')?.words, write?.words, (n: number) => t.wordsOf(n, 0)]] as const;
  return (
    <>
      <Top />
      <Page color={c.rose} foot={<Btn kind="main" big label={t.finish} onPress={close} />}>
        <Art scene="week-39" pop />
        <Title max={48} width={width - 64}>{again ? t.compare : t.testDone}</Title>
        <View accessibilityLiveRegion="polite" style={{ borderRadius: 22, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 8 }}>
          {again ? rows.map(([a, then, today, say]) => <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8 }}><Text style={s.p}>{a}</Text><Text style={[s.p, { fontFamily: font.strong, flexShrink: 1, textAlign: 'right' }]}>{`${then ?? '–'} → ${today ? say(today) : t.stillOpen}`}</Text></View>)
            : steps.map((x) => <LevelBars key={x.name} t={t} name={x.name} step={x.step} note={x.step ? undefined : x.wait ? t.stillReading : t.stillOpen} />)}
        </View>
        <Text style={[s.p, s.mid]}>{t.testDoneText}</Text>
      </Page>
    </>
  );
}
