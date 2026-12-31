import { useEffect, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { AboutMe } from './AboutMe';
import type { Message } from './claude';
import { QUESTIONS, transcript } from './me';
import { German, Note, Page, useBack } from './parts';
import { usePlace } from './place';
import { AnswerFoot } from './Speak';
import { Mother } from './Welcome';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Row, Title, Top, c, s } from './ui';
import { hush, say, useSpeech } from './voice';

const FIRST = 'Erzähl mir ein bisschen von dir. Wo lebst du, und was machst du den ganzen Tag?';
/** Not an answer: the same question again, more simply. */
const HUH = 'Das habe ich nicht verstanden. Frag bitte noch einmal, viel einfacher.';
type Kept = { asking: boolean; log: Message[] };

/** The first talk: five questions about the person. No exercise, nothing is corrected or counted. */
export function Meet({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<Kept>(app, 'meet');
  const [asking, setAsking] = useState(before?.asking ?? !!app.me.mother);
  const [log, setLog] = useState<Message[]>(before?.log ?? [{ role: 'user', content: '(Das Gespräch beginnt.)' }, { role: 'assistant', content: FIRST }]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [stage, setStage] = useState<'talk' | 'reading' | 'failed' | 'notes'>('talk');
  const alive = useRef(true);
  const over = useRef(false);
  const mic = useSpeech((x) => answer(x.text), (p) => setNote(t[p]));
  const line = log.at(-1)?.role === 'assistant' ? String(log.at(-1)!.content) : '';
  const given = log.filter((m) => m.role === 'user' && m.content !== HUH).length - 1;
  const stuck = !busy && !line;
  const heard = log.at(-2)?.role === 'user' && log.length > 2 && log.at(-2)!.content !== HUH ? String(log.at(-2)!.content) : '';
  now.current = () => (over.current || !asking || log.length < 3 ? null : { asking, log });
  useEffect(() => { alive.current = true; return () => { alive.current = false; hush(); }; }, []);
  useEffect(() => { if (asking && line && stage === 'talk') say(line); }, [asking, line]);
  useBack(close);

  function answer(text: string) {
    const next: Message[] = [...log, { role: 'user', content: text }];
    setLog(next);
    if (given + 1 >= QUESTIONS) finish(next); else request(next);
  }
  async function request(next: Message[]) {
    setBusy(true);
    setNote('');
    try {
      const text = await app.meet(next);
      if (alive.current) setLog([...next, { role: 'assistant', content: text }]);
    } catch (e) {
      if (alive.current) setNote(e instanceof Error ? e.message : String(e));
    } finally { if (alive.current) setBusy(false); }
  }
  const show = (problem: string) => { if (!alive.current) return; setNote(problem); setStage(problem ? 'failed' : 'notes'); };
  async function finish(all: Message[]) {
    hush();
    over.current = true;
    setStage('reading');
    // What was said and written in the test is about the person too.
    const tests = (['speak', 'write'] as const).map((k) => app.log.filter((e) => e.test && e.kind === k && e.text).at(-1)?.text).filter(Boolean);
    show(await app.learn('first', [transcript(all.slice(1).filter((m) => m.content !== HUH)), ...tests.map((x) => `Learner, about their week: ${x}`)].join('\n')));
  }
  async function again() { setStage('reading'); show(await app.study()); }

  if (stage === 'notes') return <AboutMe app={app} t={t} fresh close={close} />;
  if (stage !== 'talk') {
    const failed = stage === 'failed';
    return (
      <>
        <Top back={t.back} onBack={close} />
        <Page color={c.sky} foot={failed ? <Btn kind="main" big label={t.again} onPress={again} /> : undefined}>
          <Art scene={failed ? 'ask' : 'week-42'} />
          <View accessibilityLiveRegion="polite"><Title max={40} width={width - 64}>{failed ? t.checkFailed : t.noting}</Title></View>
          {failed ? <><Text style={[s.bad, s.mid]}>{note}</Text><Text style={[s.p, s.mid]}>{t.meetSafe}</Text></> : null}
        </Page>
      </>
    );
  }
  if (!asking) {
    return <><Top back={t.back} onBack={close} /><Mother t={t} lang={app.settings.lang} pick={(m) => { app.setMother(m); setAsking(true); }} /></>;
  }
  return (
    <>
      <Top back={t.back} onBack={close} right={`${Math.min(QUESTIONS, given + 1)} / ${QUESTIONS}`} />
      <Page color={c.mint} flat foot={stuck ? <Btn kind="main" big label={t.again} onPress={() => request(log)} /> : <AnswerFoot t={t} mic={mic} busy={busy} clear={() => setNote('')} send={answer} />}>
        <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
          {heard && !busy && !mic.on ? <Text style={[s.p, s.mid]}>{t.you} {heard}</Text> : null}
          {busy ? <Text style={[s.p, s.mid]}>{t.thinking}</Text> : <German size={line.length > 140 ? 24 : 29}>{line}</German>}
          <Note t={t} text={note} />
        </View>
        {mic.on ? <Text style={[s.p, s.mid]}>{mic.live.slice(-120) || t.listening}</Text> : busy || stuck ? null : (
          <>
            <View style={{ alignItems: 'center' }}><Row><Btn label={t.hear} onPress={() => say(line)} /><Btn label={t.notGot} onPress={() => { hush(); const next: Message[] = [...log, { role: 'user', content: HUH }]; setLog(next); request(next); }} /></Row></View>
            <Text style={[s.p, s.mid]}>{t.meetHelp}</Text>
          </>
        )}
        <Art scene={mic.on ? 'listen' : 'speak'} />
      </Page>
    </>
  );
}
