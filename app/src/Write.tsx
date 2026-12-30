import { useRef, useState } from 'react';
import { Text, TextInput, useWindowDimensions } from 'react-native';
import { Better } from './Better';
import { Page, useBack } from './parts';
import { countWords, MIN_WORDS, placeOf, type Entry } from './plan';
import { usePlace } from './place';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Title, Top, c, font, s } from './ui';

export function WriteBox({ app, t, ask, send, close, label, part }: { app: AppState; part?: string; t: T; ask: string; send: (e: Omit<Entry, 'at'>) => void; close: () => void; label: string }) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<{ text: string; secs: number }>(app, placeOf('write', ask));
  const [text, setText] = useState(before?.text ?? '');
  const began = useRef(Date.now() - (before?.secs ?? 0) * 1000);
  const over = useRef(false);
  now.current = () => (over.current || !text.trim() ? null : { text, secs: Math.round((Date.now() - began.current) / 1000) });
  const n = countWords(text);
  useBack(close);
  return (
    <>
      <Top left={t.end} onLeft={close} right={t.wordsOf(n, MIN_WORDS)} />
      <Page color={c.yellow} foot={<Btn kind="main" big label={label} disabled={n < MIN_WORDS} onPress={() => { over.current = true; send({ kind: 'write', secs: Math.min(2400, Math.round((Date.now() - began.current) / 1000)), words: n, text: text.trim() }); }} />}>
        {part ? <Text style={[s.p, s.mid]}>{part}</Text> : null}
        <Title max={32} width={width - 64}>{ask}</Title>
        <TextInput accessibilityLabel={t.writeHere} placeholder={t.writeHere} placeholderTextColor={c.soft} value={text} onChangeText={setText} multiline autoCorrect={false} spellCheck={false} autoComplete="off" textAlignVertical="top"
          style={[s.input, { flexGrow: 1, minHeight: 220, fontFamily: font.text, fontSize: 19, lineHeight: 28, borderWidth: 0, borderRadius: 22, padding: 18 }]} />
      </Page>
    </>
  );
}
export function Write({ app, t, ask, topic, done, close }: { app: AppState; t: T; ask: string; topic: string; done: () => void; close: () => void }) {
  const [saved, setSaved] = useState<{ at: string; text: string; n: number } | null>(null);
  if (saved) return <Better app={app} t={t} at={saved.at} request={JSON.stringify({ kind: 'text', topic, task: ask, wrote: saved.text })} source={saved.text} note={t.wordsOf(saved.n, 0)} done={done} />;
  return <WriteBox app={app} t={t} ask={ask} label={t.send} close={close} send={(e) => setSaved({ at: app.addLog(e), text: e.text!, n: e.words! })} />;
}
