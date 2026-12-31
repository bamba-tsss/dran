import { useRef, useState } from 'react';
import { Text, TextInput, useWindowDimensions } from 'react-native';
import { Better } from './Better';
import { wordsAt } from './level';
import { HelpWords, Page, useBack } from './parts';
import { countWords, placeOf, type Entry } from './plan';
import { usePlace } from './place';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Title, Top, c, font, s } from './ui';

export function WriteBox({ app, t, ask, send, close, label, part, words }: { words?: string[]; app: AppState; part?: string; t: T; ask: string; send: (e: Omit<Entry, 'at'>) => void; close: () => void; label: string }) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<{ text: string; secs: number }>(app, placeOf('write', ask));
  const [text, setText] = useState(before?.text ?? '');
  const began = useRef(Date.now() - (before?.secs ?? 0) * 1000);
  const over = useRef(false);
  now.current = () => (over.current || !text.trim() ? null : { text, secs: Math.round((Date.now() - began.current) / 1000) });
  // In a test nobody knows the level yet, so a few sentences are enough.
  const [least] = useState(() => (part ? 20 : wordsAt(app.level.write)));
  const n = countWords(text);
  useBack(close);
  return (
    <>
      <Top back={t.back} onBack={close} right={t.wordsOf(n, least)} />
      <Page color={c.yellow} foot={<Btn kind="main" big label={label} disabled={n < least} onPress={() => { over.current = true; send({ kind: 'write', secs: Math.min(2400, Math.round((Date.now() - began.current) / 1000)), words: n, text: text.trim() }); }} />}>
        {part ? <Text style={[s.p, s.mid]}>{part}</Text> : null}
        <Title max={32} width={width - 64}>{ask}</Title>
        <HelpWords t={t} words={words} />
        <TextInput accessibilityLabel={t.writeHere} placeholder={t.writeHere} placeholderTextColor={c.soft} value={text} onChangeText={setText} multiline autoCorrect={false} spellCheck={false} autoComplete="off" textAlignVertical="top"
          style={[s.input, { flexGrow: 1, minHeight: 220, fontFamily: font.text, fontSize: 19, lineHeight: 28, borderWidth: 0, borderRadius: 22, padding: 18 }]} />
      </Page>
    </>
  );
}
export function Write({ app, t, ask, topic, words, done, close, own }: { /** About the person, not to a character: worth a look for notes. */ own?: boolean; words?: string[]; app: AppState; t: T; ask: string; topic: string; done: () => void; close: () => void }) {
  const [saved, setSaved] = useState<{ at: string; text: string; n: number } | null>(null);
  if (saved) return <Better app={app} t={t} at={saved.at} request={JSON.stringify({ kind: 'text', topic, task: ask, wrote: saved.text })} source={saved.text} note={t.wordsOf(saved.n, 0)} skill="write" done={done} />;
  return <WriteBox app={app} t={t} words={words} ask={ask} label={t.send} close={close} send={(e) => { if (own) app.learn('opinion', `Partner: ${ask}\nLearner: ${e.text}`); setSaved({ at: app.addLog(e), text: e.text!, n: e.words! }); }} />;
}
