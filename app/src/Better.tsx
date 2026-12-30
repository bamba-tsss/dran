import { useEffect, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { German, Page, useBack } from './parts';
import { differ, type Pair } from './plan';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, font, s } from './ui';
import { hush, say } from './voice';

/** A mistake shows what was wrong, crossed out, and what belongs there. A correct sentence gets no red. */
export function Fix({ t, p }: { t: T; p: Pair }) {
  const d = differ(p.said, p.natural);
  const tag = (text: string, color: string) => <Text style={{ fontFamily: font.strong, fontSize: 16, lineHeight: 22, color }}>{text}</Text>;
  return (
    <View style={{ borderRadius: 22, backgroundColor: c.card, padding: 16, gap: 10 }}>
      <View style={{ gap: 2 }}>
        {tag(p.wrong ? t.wrongTag : t.saidTag, p.wrong ? c.bad : c.soft)}
        <Text style={[s.p, { fontSize: 19, lineHeight: 28 }]}>
          {p.wrong ? d.said.map((w, i) => <Text key={i}><Text style={w.off ? { color: c.bad, fontFamily: font.strong, textDecorationLine: 'line-through' } : null}>{w.text}</Text> </Text>) : p.said}
        </Text>
      </View>
      <View style={{ gap: 2 }}>
        {tag(p.wrong ? t.rightTag : t.natural, c.ink)}
        <German left size={25}>{p.wrong ? d.natural.map((w, i) => <Text key={i}><Text style={w.off ? { backgroundColor: c.mint } : null}>{w.text}</Text> </Text>) : p.natural}</German>
      </View>
      <View style={{ flexDirection: 'row' }}><Btn label={t.hear} color={c.empty} onPress={() => say(p.natural)} /></View>
    </View>
  );
}

/** What was wrong, and how a native speaker would say it. The work is saved before this screen, so a failed request loses nothing. */
export function Better({ app, t, at, request, source, skill, note, done }: { skill: 'speak' | 'write'; app: AppState; t: T; at: string; request: string; source: string; note?: string; done: () => void }) {
  const { width } = useWindowDimensions();
  const [got, setGot] = useState<{ pairs: Pair[]; reply: string; more: boolean } | null>(null);
  const [problem, setProblem] = useState('');
  const once = useRef(false);
  const load = async () => {
    setProblem('');
    try {
      const r = await app.better(request, source, skill);
      app.addBetter(at, r.pairs, r.fit);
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
          <Title max={40} width={width - 64}>{problem ? t.checkFailed : t.checking}</Title>
          {problem ? <Text style={[s.bad, s.mid]}>{problem}</Text> : null}
        </Page>
      </>
    );
  }
  const wrong = got.pairs.filter((p) => p.wrong);
  const odd = got.pairs.filter((p) => !p.wrong);
  return (
    <>
      <Top left="" right={note} />
      <Page color={c.rose} foot={<Btn kind="main" big label={t.next} onPress={done} />}>
        <Title max={42} width={width - 64}>{wrong.length ? t.wrongTitle(wrong.length) : t.noMistakes}</Title>
        {got.pairs.length ? null : <Art scene="speak" />}
        {wrong.length && skill === 'speak' ? <Text style={[s.p, s.mid]}>{t.misheard}</Text> : null}
        {wrong.map((p) => <Fix key={p.said} t={t} p={p} />)}
        {got.more ? <Text style={[s.p, s.mid]}>{t.moreWrong}</Text> : null}
        {odd.length ? <Text accessibilityRole="header" style={[s.h, s.mid]}>{t.oddTitle}</Text> : null}
        {odd.map((p) => <Fix key={p.said} t={t} p={p} />)}
        {got.reply ? <View style={{ gap: 4 }}><Text style={s.p}>{t.answerFor}</Text><German left size={23}>{got.reply}</German></View> : null}
      </Page>
    </>
  );
}
