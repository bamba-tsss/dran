import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Page, useBack } from './parts';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Title, Top, c, s } from './ui';

export function Topic({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const { width } = useWindowDimensions();
  const [ideas, setIdeas] = useState<string[] | null>(null);
  const [problem, setProblem] = useState('');
  const [own, setOwn] = useState('');
  const once = useRef(false);
  const load = async () => {
    setIdeas(null);
    setProblem('');
    try { setIdeas(await app.topics()); } catch (e) { setIdeas([]); setProblem(e instanceof Error ? e.message : String(e)); }
  };
  useEffect(() => { if (!once.current) { once.current = true; load(); } }, []);
  useBack(close);
  const take = (topic: string) => { app.makePack(topic); close(); };
  return (
    <>
      <Top back={t.back} onBack={close} />
      <Page color={c.yellow}>
        <Title max={46} width={width - 64}>{t.topicTitle}</Title>
        <Text style={[s.p, s.mid]}>{t.topicText}</Text>
        <View style={{ flexGrow: 1, justifyContent: 'center', gap: 10 }}>
          {ideas === null ? <Text accessibilityLiveRegion="polite" style={[s.p, s.mid]}>{t.topicLoad}</Text> : null}
          {ideas?.map((x) => <Btn key={x} big label={x} onPress={() => take(x)} />)}
          {problem ? <Text style={[s.bad, s.mid]}>{problem}</Text> : null}
          {ideas ? <Btn kind="quiet" label={problem ? t.again : t.topicMore} onPress={load} /> : null}
        </View>
        <TextInput accessibilityLabel={t.topicOwn} placeholder={t.topicOwn} placeholderTextColor={c.soft} value={own} onChangeText={setOwn} returnKeyType="done" maxLength={120} style={s.input} />
        {own.trim() ? <Btn kind="main" big label={t.takeIt} onPress={() => take(own.trim())} /> : null}
      </Page>
    </>
  );
}
