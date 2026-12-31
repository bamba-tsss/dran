import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { German, Page, Slider, useBack } from './parts';
import { countWords, partsOf, perMinute, placeOf, type Entry, type Text as Story } from './plan';
import { Pick } from './Pick';
import { usePlace } from './place';
import type { T } from './strings';
import { Tappable } from './Tappable';
import type { Meaning } from './teach';
import type { AppState } from './useApp';
import { Art, Btn, Row, Title, Top, c, font, s } from './ui';
import { hush, useReader } from './voice';

type Props = { app: AppState; t: T; story: Story; mode: 'listen' | 'read'; label?: string; done: (e: Omit<Entry, 'at'>) => void; close: () => void; test?: boolean; again?: boolean;
  /** A name of its own, where two texts may share a title. */ id?: string; /** A text from outside. */ own?: boolean; /** How to make it easier, when it is not a text of the week. */ simplify?: (x: Story) => Promise<Story>;
  /** Called with a simpler version of the same text, when there was not one already. */
  easier?: (x: Story) => void };

/** The place of "I don't know" among the answers. */
const UNSURE = -1;
type Stage = 'listen' | 'got' | 'ask' | 'text' | 'pick';
type Place = { stage: Stage; ask: number; picked: number | null; right: number; got?: number | null; unsure?: number; help: number; secs: number; readSecs: number; line: number; heard: boolean; y: number; result: Omit<Entry, 'at'> | null };

/** Listening: hear it, say how much came across, answer, then read along. Reading: read it, answer. `again`: only the text, once more, nothing is counted. */
export function Understand({ app, t, story, mode, label, done, close, test, again, easier, id, own, simplify }: Props) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<Place>(app, placeOf(again ? 'again' : 'text', `${id ?? story.title}${story.easier ? ' *' : ''}`));
  const [stage, setStage] = useState<Stage>(before?.stage ?? (mode === 'listen' && !again ? 'listen' : 'text'));
  const [ask, setAsk] = useState(before?.ask ?? 0);
  const [picked, setPicked] = useState<number | null>(before?.picked ?? null);
  const [right, setRight] = useState(before?.right ?? 0);
  const [got, setGot] = useState<number | null>(before?.got ?? null);
  const [unsure, setUnsure] = useState(before?.unsure ?? 0);
  const [word, setWord] = useState<{ key: string; text: string; from: string } | null>(null);
  const [meaning, setMeaning] = useState<Meaning | null>(null);
  const [problem, setProblem] = useState('');
  const [kept, setKept] = useState<string[]>([]);
  const help = useRef(before?.help ?? 0);
  // The time away does not count: both clocks go on from what was already used.
  const began = useRef(Date.now() - (before?.secs ?? 0) * 1000);
  const readFrom = useRef(Date.now() - (before?.readSecs ?? 0) * 1000);
  const readSecs = useRef(before?.readSecs ?? 0);
  const y = useRef(before?.y ?? 0);
  const over = useRef(false);
  const asked = useRef(0);
  const parts = useMemo(() => partsOf(story), [story]);
  const reader = useReader(parts, before);
  const [making, setMaking] = useState<'' | 'now' | 'failed'>('');
  const wish = useRef(0);
  const stopMaking = () => { wish.current++; setMaking(''); };
  const makeEasier = async () => {
    const mine = ++wish.current;
    reader.pause();
    setProblem('');
    setMaking('now');
    try {
      const x = await (simplify ?? app.easier)(story);
      if (mine !== wish.current) return;
      over.current = true;
      easier!({ ...x, easier: true });
    } catch (e) {
      if (mine !== wish.current) return;
      setProblem(e instanceof Error ? e.message : String(e));
      setMaking('failed');
    }
  };
  useEffect(() => () => { wish.current++; }, []);
  const closeWord = () => { asked.current++; setWord(null); };
  // One step back, never out of the exercise: a question leads back to the text or the listening it is about.
  const goBack = () => {
    if (mode === 'listen') return setStage('listen');
    readFrom.current = Date.now() - readSecs.current * 1000;
    setStage('text');
  };
  useBack(making ? stopMaking : word ? closeWord : stage === 'ask' || stage === 'got' ? goBack : close);
  useEffect(() => hush, []);

  const total = countWords(story.lines.map((l) => l.text).join(' '));
  const top = <Top back={t.back} onBack={close} right={label} />;
  const voice = <Btn big label={reader.at !== null ? t.pause : reader.heard ? t.hearAgain : t.hear} onPress={() => (reader.at !== null ? reader.pause() : reader.play())} />;
  const mute = reader.failed ? <Text style={[s.bad, s.mid]}>{t.noVoice}</Text> : null;
  const result = useRef<Omit<Entry, 'at'> | null>(before?.result ?? null);
  const since = (from: number) => Math.round((Date.now() - from) / 1000);
  const fresh = () => stage === (mode === 'listen' && !again ? 'listen' : 'text') && y.current < 40 && !reader.where().line && !reader.heard;
  now.current = () => (over.current || fresh() ? null : {
    stage, right, got, unsure, help: help.current, secs: since(began.current), readSecs: stage === 'text' ? since(readFrom.current) : readSecs.current, y: stage === 'text' ? y.current : 0, result: result.current, ...reader.where(),
    // An answer already given stays given, or it could be counted twice.
    ask, picked,
  });
  const end = (entry: Omit<Entry, 'at'>) => { over.current = true; done(entry); };
  const finish = () => {
    const entry = measured();
    if (!test) return end(entry);
    result.current = entry;
    setStage('pick');
  };
  const measured = (): Omit<Entry, 'at'> => ({
    kind: mode, right, of: story.questions.length || undefined, unsure: story.questions.length ? unsure : undefined, got: got ?? undefined, help: help.current, test, own, easier: story.easier,
    // Half an hour with the screen left open is not half an hour of training.
    secs: Math.min(1800, Math.round((Date.now() - began.current) / 1000)),
    wpm: mode === 'read' ? perMinute(total, readSecs.current) : undefined,
  });

  if (making) {
    return (
      <>
        <Top back={t.back} onBack={stopMaking} />
        <Page color={c.sky} foot={making === 'failed' ? <Btn kind="main" big label={t.again} onPress={makeEasier} /> : undefined}>
          <Art scene={making === 'failed' ? 'ask' : 'think'} low={making === 'now'} />
          <Title max={40} width={width - 64}>{making === 'failed' ? t.easier : t.makingEasier}</Title>
          {problem ? <Text style={[s.bad, s.mid]}>{problem}</Text> : null}
        </Page>
      </>
    );
  }
  const lost = easier && !story.easier ? <Btn kind="quiet" label={t.easier} onPress={makeEasier} /> : null;

  // In the test the words come after the questions, so marking them changes no result.
  if (stage === 'pick') return <Pick app={app} t={t} story={story} done={() => end(result.current!)} close={close} />;
  const afterHearing = () => setStage(story.questions.length ? 'ask' : 'text');
  const onward = story.questions.length ? t.toQuestions : t.toText;
  // Once a question is answered the estimate stays: the answers would change it. Without a voice there was nothing to understand.
  const skip = ask > 0 || picked !== null || (reader.failed && !reader.heard);
  if (stage === 'got') {
    return (
      <>
        <Top back={t.backToHear} onBack={goBack} />
        <Page color={c.sky} foot={<Btn kind="main" big label={onward} disabled={got === null} onPress={afterHearing} />}>
          <Title max={44} width={width - 64}>{t.gotTitle}</Title>
          <Art scene="think" />
          {got === null ? <Text style={[s.p, s.mid]}>{t.gotHelp}</Text> : <German size={44}>{`${got} %`}</German>}
          <Slider label={t.gotTitle} low={t.gotNone} high={t.gotAll} value={got} change={setGot} />
          {got !== null && got < 50 ? lost : null}
        </Page>
      </>
    );
  }
  if (stage === 'listen') {
    return (
      <>
        {top}
        <Page color={c.mint} foot={<Btn kind="main" big label={skip ? onward : t.next} disabled={!reader.heard && !reader.failed} onPress={() => { reader.pause(); if (skip) afterHearing(); else setStage('got'); }} />}>
          <Text style={[s.p, s.mid]}>{t.listenFirst}</Text>
          <Title max={44} width={width - 64}>{story.title}</Title>
          <Art scene="listen" />
          <View accessible accessibilityRole="progressbar" accessibilityLabel={t.stepListen} accessibilityValue={{ min: 0, max: parts.length, now: reader.at !== null ? reader.at + 1 : reader.heard ? parts.length : 0 }} style={{ height: 10, borderRadius: 5, backgroundColor: c.card, overflow: 'hidden' }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: c.ink, width: `${reader.at !== null ? ((reader.at + 1) / parts.length) * 100 : reader.heard ? 100 : 0}%` }} />
          </View>
          {mute}
          {voice}
          {reader.at !== null && parts.length > 30 ? <Btn kind="quiet" label={t.bit} onPress={reader.back} /> : null}
          {reader.heard ? null : lost}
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
        <Top back={mode === 'listen' ? t.backToHear : t.backToText} onBack={goBack} right={`${ask + 1} / ${story.questions.length}`} />
        <Page id={`q${ask}`} color={c.sky} foot={<Btn kind="main" big label={last && mode === 'listen' && !test ? t.toText : t.next} disabled={picked === null} onPress={next} />}>
          <View style={{ flexGrow: 1, justifyContent: 'center' }}><Title max={38} width={width - 64}>{q.ask}</Title></View>
          {q.options.map((o, i) => (
            <Btn key={o} big label={o} disabled={picked !== null && i !== picked && i !== q.right} color={picked === null ? undefined : i === q.right ? c.mint : i === picked ? c.rose : undefined}
              onPress={() => { if (picked !== null) return; setPicked(i); if (i === q.right) setRight(right + 1); }} />
          ))}
          <Btn big kind={picked === UNSURE ? 'plain' : 'quiet'} label={t.dontKnow} disabled={picked !== null && picked !== UNSURE} onPress={() => { if (picked !== null) return; setPicked(UNSURE); setUnsure(unsure + 1); }} />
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
  const reading = mode === 'read' && !again;
  return (
    <>
      {top}
      <Page id="text" y={y} color={reading ? c.yellow : c.mint} foot={
        <>
          {word ? (
            <View accessibilityLiveRegion="polite" style={{ borderRadius: 24, backgroundColor: c.empty, padding: 16, gap: 6 }}>
              <German left size={26}>{meaning?.word ?? word.text}</German>
              {meaning ? <><Text style={s.p}>{meaning.german}</Text><Text style={s.soft}>{meaning.portuguese}</Text></> : problem ? <Text style={s.bad}>{problem}</Text> : <Text style={s.p}>{t.asking}</Text>}
              <Row>
                {meaning ? <Btn label={kept.includes(meaning.word) ? t.kept : t.keep} disabled={kept.includes(meaning.word)} color={c.card} onPress={() => { app.add(meaning.word, story.title, word?.from); setKept([...kept, meaning.word]); }} /> : null}
                <Btn label={t.back} color={c.card} onPress={closeWord} />
              </Row>
            </View>
          ) : null}
          <Btn kind="main" big label={again ? t.back : reading ? t.finished : t.next} onPress={() => {
            hush();
            if (again) return close();
            if (!reading) return finish();
            readSecs.current = Math.round((Date.now() - readFrom.current) / 1000);
            setWord(null);
            if (story.questions.length) setStage('ask'); else finish();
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
        {lost}
      </Page>
    </>
  );
}
