import { useEffect, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { German, Page, useBack } from './parts';
import type { Pair } from './plan';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, s } from './ui';
import { hush, say } from './voice';

/** How a native speaker would say it. The work is saved before this screen, so a failed request loses nothing. */
export function Better({ app, t, at, request, source, note, done }: { app: AppState; t: T; at: string; request: string; source: string; note?: string; done: () => void }) {
  const { width } = useWindowDimensions();
  const [got, setGot] = useState<{ pairs: Pair[]; reply: string } | null>(null);
  const [problem, setProblem] = useState('');
  const once = useRef(false);
  const load = async () => {
    setProblem('');
    try {
      const r = await app.better(request, source);
      app.addBetter(at, r.pairs);
      setGot(r);
    } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  useEffect(() => { if (!once.current) { once.current = true; load(); } return hush; }, []);
  useBack(done);
  if (!got) {
    return (
      <>
        <Top left="" right={note} />
        <Page color={c.sky} foot={problem ? <><Btn kind="main" big label={t.again} onPress={load} /><Btn big label={t.without} onPress={done} color={c.empty} /></> : undefined}>
          <Art scene={problem ? 'ask' : 'think'} low={!problem} />
          <Title max={40} width={width - 64}>{problem ? t.natural : t.checking}</Title>
          {problem ? <Text style={[s.bad, s.mid]}>{problem}</Text> : null}
        </Page>
      </>
    );
  }
  return (
    <>
      <Top left="" right={note} />
      <Page color={c.rose} foot={<Btn kind="main" big label={t.next} onPress={done} />}>
        <Title max={42} width={width - 64}>{got.pairs.length ? t.natural : t.allNatural}</Title>
        {got.pairs.length ? null : <Art scene="speak" />}
        {got.pairs.map((p) => (
          <View key={p.said} style={{ borderRadius: 22, backgroundColor: c.card, padding: 16, gap: 8 }}>
            <Text style={s.soft}>{t.you} {p.said}</Text>
            <German left size={25}>{p.natural}</German>
            <View style={{ flexDirection: 'row' }}><Btn label={t.hear} color={c.empty} onPress={() => say(p.natural)} /></View>
          </View>
        ))}
        {got.reply ? <View style={{ gap: 4 }}><Text style={s.p}>{t.answerFor}</Text><German left size={23}>{got.reply}</German></View> : null}
      </Page>
    </>
  );
}
