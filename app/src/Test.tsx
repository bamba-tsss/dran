import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { keepRecording } from './files';
import { sameDay } from './memory';
import { Page, useBack } from './parts';
import { type Entry } from './plan';
import { Monologue } from './Speak';
import { HEAR, READ } from './startTest';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, font, s } from './ui';
import { Understand } from './Understand';
import { WriteBox } from './Write';

/** The four skills at the start; speaking and writing again every 30 days. */
export function Test({ app, t, again, close }: { app: AppState; t: T; again: boolean; close: () => void }) {
  // What was already finished today is not asked again.
  const [steps] = useState(() => (['listen', 'read', 'speak', 'write'] as const).slice(again ? 2 : 0).filter((k) => !app.log.some((e) => e.test && e.kind === k && sameDay(e.at, new Date()))));
  const [at, setAt] = useState(0);
  const save = async (e: Omit<Entry, 'at'>, uri?: string) => {
    const kept = uri ? await keepRecording(uri, `test-${Date.now()}.wav`) : undefined;
    app.addLog({ ...e, test: true, uri: kept });
    setAt((n) => n + 1);
  };
  const step = steps[at];
  const part = (name: string) => t.part(name, 4 - steps.length + at + 1 - (again ? 2 : 0), again ? 2 : 4);
  if (step === 'listen' || step === 'read') return <Understand key={step} app={app} t={t} story={step === 'listen' ? HEAR : READ} mode={step} test label={part(step === 'listen' ? t.stepListen : t.stepRead)} done={save} close={close} />;
  if (step === 'speak') return <Monologue t={t} label={part(t.stepSpeak)} ask={t.testSpeak} done={save} close={close} />;
  if (step === 'write') return <WriteBox app={app} t={t} part={part(t.stepWrite)} ask={t.testWrite} label={t.finish} send={save} close={close} />;
  return <Result app={app} t={t} again={again} close={close} />;
}
function Result({ app, t, again, close }: { app: AppState; t: T; again: boolean; close: () => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  const last = (k: Entry['kind']) => app.log.filter((e) => e.test && e.kind === k).at(-1);
  const [listen, read, speak, write] = [last('listen'), last('read'), last('speak'), last('write')];
  const rows: [string, string][] = [
    ...(again ? [] : [[t.stepListen, `${listen?.right ?? 0} / ${listen?.of ?? 3}`], [t.stepRead, `${read?.right ?? 0} / ${read?.of ?? 3}`]] as [string, string][]),
    [t.stepSpeak, t.perMin(speak?.wpm ?? 0)], [t.stepWrite, t.wordsOf(write?.words ?? 0, 0)],
  ];
  return (
    <>
      <Top left="Dran" />
      <Page color={c.rose} foot={<Btn kind="main" big label={t.finish} onPress={close} />}>
        <Art scene="week-39" pop />
        <Title max={48} width={width - 64}>{again ? t.compare : t.testDone}</Title>
        <View style={{ borderRadius: 22, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 8 }}>
          {rows.map(([a, b]) => <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8 }}><Text style={s.p}>{a}</Text><Text style={[s.p, { fontFamily: font.strong, flexShrink: 1, textAlign: 'right' }]}>{b}</Text></View>)}
        </View>
        <Text style={[s.p, s.mid]}>{t.testDoneText}</Text>
      </Page>
    </>
  );
}
