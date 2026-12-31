import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Better } from './Better';
import { speechRequest, type Said } from './ears';
import type { Message } from './claude';
import { transcript } from './me';
import { clock, German, HelpWords, Note, Page, useBack } from './parts';
import { roundsAt } from './level';
import { countWords, perMinute, placeOf, spokenEntry, TURNS, type Entry } from './plan';
import { usePlace } from './place';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Row, Title, Top, c, s } from './ui';
import { hearAgain, hush, say, useSpeech, type Spoken } from './voice';

type Props = { app: AppState; t: T; done: () => void; close: () => void };
type Saved = { at: string; text: string; note: string };
/** Waits for the other hearings, but not for long: without them the corrections still work. */
const inTime = (all: Promise<unknown>[]) => Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 15000))]);

/** Only the words of a talk. After a break the level may have changed, and Claude's earlier thoughts no longer fit. */
const plain = (log: Message[]) => log.map((m): Message => (typeof m.content === 'string' ? m : { role: m.role, content: (m.content ?? []).map((b) => (b.type === 'text' ? b.text : '')).join('') }));

/** Say the answer, or type it. */
export function AnswerFoot({ t, mic, busy, clear, send }: { t: T; mic: ReturnType<typeof useSpeech>; busy: boolean; clear: () => void; send: (text: string) => void }) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  return typing ? (
    <>
      <TextInput accessibilityLabel={t.writeHere} placeholder={t.writeHere} placeholderTextColor={c.soft} value={draft} onChangeText={setDraft} multiline style={[s.input, { maxHeight: 140 }]} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn big grow label={t.speak} color={c.empty} onPress={() => setTyping(false)} />
        <Btn kind="main" big grow label={t.send} disabled={busy || !draft.trim()} onPress={() => { const x = draft.trim(); setDraft(''); send(x); }} />
      </View>
    </>
  ) : (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {mic.on ? null : <Btn big grow label={t.typeIt} color={c.empty} disabled={busy} onPress={() => { hush(); setTyping(true); }} />}
      <Btn kind="main" big grow label={mic.on ? `${t.stop} ${clock(mic.secs)}` : t.speak} disabled={busy} onPress={() => { clear(); if (mic.on) mic.stop(); else mic.start(); }} />
    </View>
  );
}

/** A talk by voice: the other side says one thing, then it is your turn. */
export function Talk({ app, t, task, opening, start, ending, done, close }: Props & { task: 'talk' | 'debate' | 'free'; /** The first line. The open talk has none: Claude says it. */ opening: string; start?: string; /** Only the corrections of a talk that was left open. */ ending?: boolean }) {
  // A talk that was left halfway goes on where it stopped.
  const free = task === 'free';
  const slot = free ? 'free' : 'talk';
  const unit = free ? 'free' : `${app.pack?.week}/${app.pack?.done.length}/${opening}`;
  const [before] = useState(() => (app.settings[slot]?.unit === unit ? app.settings[slot] : undefined));
  const [log, setLog] = useState<Message[]>(before ? plain(before.log) : [{ role: 'user', content: start ?? '(Das Gespräch beginnt.)' }, ...(opening ? [{ role: 'assistant', content: opening } as Message] : [])]);
  const [line, setLine] = useState(before?.line ?? opening);
  const [mine, setMine] = useState('');
  const [turns, setTurns] = useState(before?.said.length ?? 0);
  const [busy, setBusy] = useState(!line);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);
  const said = useRef<Said[]>(before ? [...before.said] : []);
  const help = useRef(0);
  const alive = useRef(true);
  const again = useRef<Promise<unknown>[]>([]);
  const mic = useSpeech((x) => answer(x), (p) => setNote(t[p]), true);
  useEffect(() => { alive.current = true; if (ending) end(); else if (log.at(-1)?.role === 'user') request(log); else say(line); return () => { alive.current = false; hush(); }; }, []);
  useBack(close);

  function answer(x: Spoken | { text: string; secs: 0 }) {
    const mine: Said = { text: x.text, secs: x.secs };
    said.current.push(mine);
    if ('uris' in x) again.current.push(hearAgain(x.uris, app.ears).then((also) => { if (also.length) mine.also = also; }));
    setMine(x.text);
    setTurns(said.current.length);
    if (!free && said.current.length >= TURNS) return end();
    const next: Message[] = [...log, { role: 'user', content: x.text }];
    // Kept before asking: whoever leaves now finds this answer again.
    app.putSettings({ [slot]: { unit, log: next, line, said: [...said.current] } });
    request(next);
  }
  /** Not a turn of its own: the other side says the same again, more simply. */
  function simpler() {
    hush();
    help.current++;
    setMine('');
    request([...log, { role: 'user', content: 'Das habe ich nicht verstanden. Sag es bitte noch einmal, viel einfacher.' }]);
  }
  async function request(next: Message[]) {
    setLog(next);
    setBusy(true);
    setNote('');
    try {
      const r = await app.talk(task, next);
      if (!alive.current) return;
      const all = [...next, { role: 'assistant', content: r.content } as Message];
      setLog(all);
      app.putSettings({ [slot]: { unit, log: all, line: r.text, said: [...said.current] } });
      setLine(r.text);
      say(r.text);
    } catch (e) {
      if (alive.current) setNote(e instanceof Error ? e.message : String(e));
    } finally { if (alive.current) setBusy(false); }
  }
  function end() {
    hush();
    const entry = spokenEntry(said.current, help.current);
    const text = entry.text!;
    app.putSettings({ [slot]: undefined });
    // The last answer ends the week's talk, so it is not in the log yet. In an open one it is.
    const all = plain(log).slice(free ? 0 : 1);
    const last = said.current.at(-1);
    if (!free && last && all.at(-1)?.role === 'assistant') all.push({ role: 'user', content: last.text });
    if (last) app.learn(task, transcript(all));
    setSaved({ at: app.addLog(entry), text, note: entry.wpm ? t.perMin(entry.wpm) : '' });
  }
  if (saved) return <Better app={app} t={t} at={saved.at} request={async () => { await inTime(again.current); return speechRequest(said.current); }} source={saved.text} skill="speak" note={saved.note} done={done} />;
  if (ending) return null;
  const stuck = !busy && log.at(-1)?.role === 'user';
  return (
    <>
      <Top back={t.back} onBack={close} right={free ? undefined : `${Math.min(TURNS, turns + 1)} / ${TURNS}`} />
      <Page color={c.mint} flat foot={
        stuck ? <><Btn kind="main" big label={t.again} onPress={() => request(log)} />{turns ? <Btn big label={t.without} color={c.empty} onPress={end} /> : null}</>
        : <><AnswerFoot t={t} mic={mic} busy={busy} clear={() => setNote('')} send={(text) => answer({ text, secs: 0 })} />{free && turns && !busy && !mic.on ? <Btn label={t.endTalk} color={c.empty} onPress={end} /> : null}</>
      }>
        <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
          {mine ? <Text style={[s.p, s.mid]}>{t.you} {mine}</Text> : null}
          {busy ? <Text style={[s.p, s.mid]}>{t.thinking}</Text> : stuck ? null : <German size={line.length > 140 ? 24 : 29}>{line}</German>}
          <Note t={t} text={note} />
        </View>
        {busy || stuck || mic.on ? null : <View style={{ alignItems: 'center' }}><Row><Btn label={t.hear} onPress={() => say(line)} /><Btn label={t.notGot} onPress={simpler} /></Row></View>}
        {mic.on ? <Text style={[s.p, s.mid]}>{mic.live.slice(-120) || t.listening}</Text> : null}
        <Art scene={mic.on ? 'listen' : task === 'debate' ? 'week-10' : 'speak'} />
      </Page>
    </>
  );
}

/** The same story three times, each time with less time. */
export function Retell({ app, t, title, words, done, close }: Props & { title: string; words?: string[] }) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<{ pace: number[]; all: Spoken[] }>(app, placeOf('retell', title));
  const [round, setRound] = useState(before?.pace.length ?? 0);
  const [pace, setPace] = useState<number[]>(before?.pace ?? []);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);
  const all = useRef<Spoken[]>(before?.all ?? []);
  const also = useRef<Promise<Said> | null>(null);
  now.current = () => (saved || !pace.length || pace.length > 2 ? null : { pace, all: all.current });
  // Fixed when it opens, so the rounds do not change on the way.
  const [rounds] = useState(() => roundsAt(app.level.speak));
  const limit = rounds[Math.min(round, 2)];
  const mic = useSpeech((x) => {
    all.current.push(x);
    const paces = [...pace, perMinute(countWords(x.text), x.secs)];
    setPace(paces);
    if (round < 2) { hearAgain(x.uris, []); return setRound(round + 1); }
    const text = x.text;
    also.current = hearAgain(x.uris, app.ears).then((h) => ({ text, secs: x.secs, also: h }));
    setSaved({ at: app.addLog({ kind: 'speak', secs: all.current.reduce((a, y) => a + y.secs, 0), wpm: paces[2], words: countWords(text), text }), text, note: t.perMin(paces[2]) });
  }, (p) => setNote(t[p]), true);
  useBack(close);
  if (saved) return <Better app={app} t={t} at={saved.at} request={async () => { await inTime([also.current!]); const x = await Promise.race([also.current!, { text: saved.text, secs: 0 }]); return speechRequest([x], `retelling the story "${title}"`); }} source={saved.text} skill="speak" note={saved.note} done={done} />;
  return (
    <>
      <Top back={t.back} onBack={close} right={t.round(round + 1)} />
      <Page color={mic.on ? c.sky : c.yellow} foot={<Btn kind="main" big label={mic.on ? t.stop : t.speak} onPress={() => { setNote(''); if (mic.on) mic.stop(); else mic.start(limit); }} />}>
        <Text style={[s.p, s.mid]}>{title}</Text>
        <Title max={mic.on ? 84 : 48} width={width - 64}>{mic.on ? clock(limit - mic.secs) : round ? t.faster : t.retellTitle}</Title>
        {mic.on ? null : <Text style={[s.p, s.mid]}>{t.retellText(clock(limit))}</Text>}
        <HelpWords t={t} words={words} />
        <Art scene={mic.on ? 'listen' : 'week-16'} />
        {pace.length && !mic.on ? <View style={{ gap: 2 }}>{pace.map((n, i) => <Text key={i} style={[s.p, s.mid]}>{t.round(i + 1)}: {t.perMin(n)}</Text>)}</View> : null}
        <Note t={t} text={note} />
      </Page>
    </>
  );
}

/** Two minutes on your own, recorded, for the test. */
export function Monologue({ t, ask, done, close, label }: { t: T; ask: string; label: string; done: (e: Omit<Entry, 'at'>, uri?: string) => void; close: () => void }) {
  const { width } = useWindowDimensions();
  const [note, setNote] = useState('');
  const mic = useSpeech((x) => done({ kind: 'speak', test: true, secs: x.secs, words: countWords(x.text), wpm: perMinute(countWords(x.text), x.secs), text: x.text }, x.uri), (p) => setNote(t[p]));
  useBack(close);
  return (
    <>
      <Top back={t.back} onBack={close} right={label} />
      <Page color={mic.on ? c.sky : c.yellow} foot={<><Btn kind="main" big label={mic.on ? t.stop : t.speak} onPress={() => { setNote(''); if (mic.on) mic.stop(); else mic.start(120, true); }} />
        {/* Without a microphone the test still goes on, and speaking stays open. */}
        {note && !mic.on ? <Btn kind="quiet" label={t.skipSpeak} onPress={() => done({ kind: 'speak', test: true, secs: 0 })} /> : null}</>}>
        {mic.on ? <Title max={84} width={width - 64}>{clock(120 - mic.secs)}</Title> : null}
        <Title max={mic.on ? 26 : 38} width={width - 64}>{ask}</Title>
        <Art scene={mic.on ? 'listen' : 'speak'} />
        <Note t={t} text={note} />
      </Page>
    </>
  );
}
