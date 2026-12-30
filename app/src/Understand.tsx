import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { German, Page, useBack } from './parts';
import { countWords, perMinute, sentences, type Entry, type Text as Story } from './plan';
import { Pick } from './Pick';
import type { T } from './strings';
import { Tappable } from './Tappable';
import type { Meaning } from './teach';
import type { AppState } from './useApp';
import { Art, Btn, Row, Title, Top, c, font, s } from './ui';
import { hush, useReader } from './voice';

type Props = { app: AppState; t: T; story: Story; mode: 'listen' | 'read'; label?: string; done: (e: Omit<Entry, 'at'>) => void; close: () => void; test?: boolean };

/** Listening: hear it, answer, then read along. Reading: read it, answer. */
export function Understand({ app, t, story, mode, label, done, close, test }: Props) {
  const { width } = useWindowDimensions();
  const [stage, setStage] = useState<'listen' | 'ask' | 'text' | 'pick'>(mode === 'listen' ? 'listen' : 'text');
  const [ask, setAsk] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [word, setWord] = useState<{ key: string; text: string; from: string } | null>(null);
  const [meaning, setMeaning] = useState<Meaning | null>(null);
  const [problem, setProblem] = useState('');
  const [kept, setKept] = useState<string[]>([]);
  const help = useRef(0);
  const began = useRef(Date.now());
  const readFrom = useRef(Date.now());
  const readSecs = useRef(0);
  const asked = useRef(0);
  const second = story.lines.find((l) => l.who && l.who !== story.lines.find((x) => x.who)?.who)?.who;
  const parts = useMemo(() => story.lines.flatMap((l, i) => sentences(l.text).map((text) => ({ text, line: i, second: !!second && l.who === second }))), [story, second]);
  const reader = useReader(parts);
  useBack(close);
  useEffect(() => hush, []);

  const total = countWords(story.lines.map((l) => l.text).join(' '));
  const top = <Top left={t.end} onLeft={close} right={label} />;
  const voice = <Btn big label={reader.at !== null ? t.pause : reader.heard ? t.hearAgain : t.hear} onPress={() => (reader.at !== null ? reader.pause() : reader.play())} />;
  const mute = reader.failed ? <Text style={[s.bad, s.mid]}>{t.noVoice}</Text> : null;
  const result = useRef<Omit<Entry, 'at'> | null>(null);
  const finish = () => {
    const entry = measured();
    if (!test) return done(entry);
    result.current = entry;
    setStage('pick');
  };
  const measured = (): Omit<Entry, 'at'> => ({
    kind: mode, right, of: story.questions.length, help: help.current, test,
    // Half an hour with the screen left open is not half an hour of training.
    secs: Math.min(1800, Math.round((Date.now() - began.current) / 1000)),
    wpm: mode === 'read' ? perMinute(total, readSecs.current) : undefined,
  });

  // In the test the words come after the questions, so marking them changes no result.
  if (stage === 'pick') return <Pick app={app} t={t} story={story} done={() => done(result.current!)} />;
  if (stage === 'listen') {
    return (
      <>
        {top}
        <Page color={c.mint} foot={<Btn kind="main" big label={t.toQuestions} disabled={!reader.heard && !reader.failed} onPress={() => { reader.pause(); setStage('ask'); }} />}>
          <Text style={[s.p, s.mid]}>{t.listenFirst}</Text>
          <Title max={44} width={width - 64}>{story.title}</Title>
          <Art scene="listen" />
          <View accessibilityElementsHidden style={{ height: 10, borderRadius: 5, backgroundColor: c.card, overflow: 'hidden' }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: c.ink, width: `${reader.at !== null ? ((reader.at + 1) / parts.length) * 100 : reader.heard ? 100 : 0}%` }} />
          </View>
          {mute}
          {voice}
        </Page>
      </>
    );
  }
  if (stage === 'ask') {
    const q = story.questions[ask];
    const last = ask === story.questions.length - 1;
    const next = () => {
      if (!last) { setAsk(ask + 1); setPicked(null); return; }
      if (mode === 'listen' && !test) setStage('text'); else finish();
    };
    return (
      <>
        <Top left={t.end} onLeft={close} right={`${ask + 1} / ${story.questions.length}`} />
        <Page id={`q${ask}`} color={c.sky} foot={<Btn kind="main" big label={last && mode === 'listen' && !test ? t.toText : t.next} disabled={picked === null} onPress={next} />}>
          <View style={{ flexGrow: 1, justifyContent: 'center' }}><Title max={38} width={width - 64}>{q.ask}</Title></View>
          {q.options.map((o, i) => (
            <Btn key={o} big label={o} disabled={picked !== null && i !== picked && i !== q.right} color={picked === null ? undefined : i === q.right ? c.mint : i === picked ? c.rose : undefined}
              onPress={() => { if (picked !== null) return; setPicked(i); if (i === q.right) setRight(right + 1); }} />
          ))}
        </Page>
      </>
    );
  }
  async function look(key: string, text: string, from: string) {
    reader.pause();
    const mine = ++asked.current;
    setWord({ key, text, from });
    setMeaning(null);
    setProblem('');
    help.current++;
    const known = app.words.find((w) => w.info && [w.info.word.replace(/^(der|die|das|sich) /, ''), ...w.info.sentences.map((x) => x.hit)].some((f) => f.toLowerCase() === text.toLowerCase()))?.info;
    if (known) { setMeaning(known); setKept((k) => [...k, known.word]); return; }
    try {
      const m = await app.lookup(text, from);
      if (mine === asked.current) setMeaning(m);
    } catch (e) {
      if (mine === asked.current) setProblem(e instanceof Error ? e.message : String(e));
    }
  }
  const reading = mode === 'read';
  return (
    <>
      {top}
      <Page color={reading ? c.yellow : c.mint} foot={
        <>
          {word ? (
            <View accessibilityLiveRegion="polite" style={{ borderRadius: 24, backgroundColor: c.empty, padding: 16, gap: 6 }}>
              <German left size={26}>{meaning?.word ?? word.text}</German>
              {meaning ? <><Text style={s.p}>{meaning.german}</Text><Text style={s.soft}>{meaning.portuguese}</Text></> : problem ? <Text style={s.bad}>{problem}</Text> : <Text style={s.p}>{t.asking}</Text>}
              <Row>
                {meaning ? <Btn label={kept.includes(meaning.word) ? t.kept : t.keep} disabled={kept.includes(meaning.word)} color={c.card} onPress={() => { app.add(meaning.word, story.title); setKept([...kept, meaning.word]); }} /> : null}
                <Btn label={t.back} color={c.card} onPress={() => { asked.current++; setWord(null); }} />
              </Row>
            </View>
          ) : null}
          <Btn kind="main" big label={reading ? t.finished : t.next} onPress={() => {
            hush();
            if (!reading) return finish();
            readSecs.current = Math.round((Date.now() - readFrom.current) / 1000);
            setWord(null);
            setStage('ask');
          }} />
        </>
      }>
        <Title max={40} width={width - 64}>{story.title}</Title>
        <Text style={[s.p, s.mid]}>{test ? t.readFirst : t.tapWord}</Text>
        {story.lines.map((l, i) => (
          <View key={i} style={{ gap: 2 }}>
            {l.who ? <Text style={[s.p, { fontFamily: font.strong }]}>{l.who}</Text> : null}
            <Text style={{ fontFamily: font.text, fontSize: 20, lineHeight: 31, color: c.ink }}>
              {parts.map((p, n) => (p.line !== i ? null : (
                <Text key={n} style={reader.at === n ? { backgroundColor: c.card } : null}>
                  {test ? `${p.text} ` : <Tappable of={p.text} id={`${n}`} active={word ? [word.key] : []} tap={look} />}
                </Text>
              )))}
            </Text>
          </View>
        ))}
        {reading ? null : <>{mute}{voice}</>}
      </Page>
    </>
  );
}
