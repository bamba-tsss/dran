import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import type { Scene } from './cards';
import { Feel } from './Feel';
import { current, LENGTHS, minutesOf, round, shelf, type Kept } from './library';
import { Page, useBack, Way } from './parts';
import { partsOf, sums } from './plan';
import type { T } from './strings';
import { freeStart } from './teach';
import type { AppState } from './useApp';
import { Art, Btn, Row, Title, TabTop, Top, c, s } from './ui';
import { Understand } from './Understand';
import { useReader } from './voice';
import { weekAt } from './week';

const fromName = (t: T, k: Kept) => (k.from === 'own' ? t.fromOwn : k.from === 'long' ? t.fromLong : t.fromWeek);

const LOOK: Record<Kept['from'], { scene: Scene; color: string }> = { long: { scene: 'listen', color: c.mint }, own: { scene: 'read', color: c.yellow }, week: { scene: 'walk', color: c.sky } };

/** The next thing to hear, and everything else to read and hear beyond the day's work. */
export function TextsTab({ app, t, open, go }: { app: AppState; t: T; open: (id: string, hear?: boolean) => void; go: (page: 'all' | 'long' | 'paste' | 'wait') => void }) {
  const { width, height } = useWindowDimensions();
  const all = shelf(app.texts);
  const again = round(app.texts);
  const now = weekAt(new Date().toISOString());
  const { minutes } = sums(app.log.filter((e) => !e.test && (e.kind === 'listen' || e.kind === 'read') && weekAt(e.at) === now));
  const long = (k: Kept) => minutesOf(current(k), app.level.listen);
  const next = all.find((k) => !k.done);
  // What went wrong with an own text stands on its page.
  const state = app.job?.what === 'own' && app.job.state === 'failed' ? undefined : app.job?.state;
  const key = !!app.apiKey;
  const card: { scene: Scene; color: string; title: string; text: string; act?: { label: string; go: () => void } } =
    next ? { ...LOOK[next.from], color: c.yellow, title: current(next).title, text: `${fromName(t, next)} · ${t.min(long(next))}`, act: { label: next.from === 'own' ? t.openText_ : t.hear, go: () => open(next.id, next.from !== 'own') } }
    : state === 'busy' ? { scene: 'week-12', color: c.mint, title: t.longMaking, text: t.waitText }
    : again.length ? { scene: 'week-32', color: c.sky, title: t.hearThem, text: t.nTexts(again.length, again.reduce((a, k) => a + long(k), 0)), act: { label: again.length > 1 ? t.hearAllNow : t.hear, go: () => go('all') } }
    : key ? { scene: 'week-13', color: c.mint, title: t.longTitle, text: t.longFor, act: { label: t.choose, go: () => go('long') } }
    : { scene: 'week-30', color: c.yellow, title: t.ownTitle, text: t.ownLike, act: { label: t.ownHere, go: () => go('paste') } };
  const rest = all.filter((k) => k !== next);
  const empty = !all.length && state !== 'busy';
  return (
    <>
      <TabTop name={t.texts} fact={minutes ? t.minWeek(minutes) : undefined} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
        <View style={[s.full, { flexGrow: 0, minHeight: Math.max(380, height * (rest.length ? 0.55 : 0.68)), backgroundColor: card.color }]}>
          <Art scene={card.scene} />
          <Title max={48} width={width - 64}>{card.title}</Title>
          <Text accessibilityLiveRegion="polite" style={[s.p, s.mid]}>{card.text}</Text>
          {card.act ? <Btn kind="main" big label={card.act.label} onPress={card.act.go} /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {key && (!empty || state === 'failed') ? <Btn big grow tight color={c.empty} label={state === 'busy' ? t.busyShort : state === 'failed' ? t.failShort : t.longShort} onPress={() => go(state === 'busy' || state === 'failed' ? 'wait' : 'long')} /> : null}
          {empty && !key ? null : <Btn big grow tight color={c.empty} label={t.ownShort} onPress={() => go('paste')} />}
        </View>
        {rest.length ? <Text accessibilityRole="header" style={[s.h, { paddingHorizontal: 10, paddingTop: 6 }]}>{t.shelf}</Text> : null}
        {next && again.length > 1 ? <Btn label={t.hearAll} color={c.empty} onPress={() => go('all')} /> : null}
        {rest.map((k) => (
          <Way key={k.id} {...LOOK[k.from]} title={current(k).title} text={[k.done ? '' : t.isNew, fromName(t, k), t.min(long(k))].filter(Boolean).join(' · ')} go={() => open(k.id)} />
        ))}
      </ScrollView>
    </>
  );
}

/** Asking for something long to hear. */
export function LongPage({ app, t, close, wait }: { app: AppState; t: T; close: () => void; wait: () => void }) {
  const { width } = useWindowDimensions();
  const [topic, setTopic] = useState('');
  const busy = app.job?.state === 'busy';
  useBack(close);
  return (
    <>
      <Top back={t.back} onBack={close} />
      <Page color={c.mint} foot={<View style={{ flexDirection: 'row', gap: 8 }}>{LENGTHS.map((n, i) => <Btn key={n} big grow tight kind={i ? 'plain' : 'main'} color={i ? c.empty : undefined} label={t.minutes(n)} disabled={busy} onPress={() => { if (app.makeLong(topic, n)) wait(); }} />)}</View>}>
        <Art scene="week-13" />
        <Title max={44} width={width - 64}>{t.longAsk}</Title>
        <Text style={[s.p, s.mid]}>{busy ? t.busyOther : t.longText}</Text>
        <TextInput accessibilityLabel={t.longTopic} placeholder={t.longTopic} placeholderTextColor={c.soft} value={topic} onChangeText={setTopic} maxLength={200} returnKeyType="done" style={s.input} />
      </Page>
    </>
  );
}
/** A text of the person's own. */
export function PastePage({ app, t, draft, keep, close, open, wait }: { /** Kept while the app is open, so that going back loses nothing. */ draft: string; keep: (x: string) => void; app: AppState; t: T; close: () => void; open: (id: string) => void; wait: () => void }) {
  const { width } = useWindowDimensions();
  const [raw, setRaw_] = useState(draft);
  const setRaw = (x: string) => { setRaw_(x); keep(x); };
  const [note, setNote] = useState('');
  useBack(close);
  const save = () => { const r = app.addOwn(raw); if (r.problem) return setNote(r.problem); keep(''); if (r.waiting) wait(); else open(r.id); };
  return (
    <>
      <Top back={t.back} onBack={close} />
      <Page color={c.yellow} foot={<Btn kind="main" big label={t.ownSave} disabled={!raw.trim()} onPress={save} />}>
        {raw.trim() ? null : <Art scene="week-30" />}
        <Title max={44} width={width - 64}>{t.ownTitle}</Title>
        <Text style={[s.p, s.mid]}>{t.ownText}</Text>
        <TextInput accessibilityLabel={t.ownHere} placeholder={t.ownHere} placeholderTextColor={c.soft} value={raw} onChangeText={(x) => { setRaw(x); setNote(''); }} multiline autoCorrect={false} spellCheck={false} textAlignVertical="top" style={[s.input, { minHeight: raw.trim() ? 240 : 110, maxHeight: 360 }]} />
        {note ? <Text accessibilityLiveRegion="polite" style={[s.bad, s.mid]}>{note}</Text> : null}
      </Page>
    </>
  );
}
/** Claude is at it, or it did not work. Nobody has to stay here. */
export function WaitPage({ app, t, close, open }: { app: AppState; t: T; close: () => void; open: (id: string) => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  const job = app.job;
  if (!job) return null;
  const own = job.what === 'own';
  const failed = job.state === 'failed';
  const again = () => (own ? app.prepare(job.id) : app.makeLong(job.topic, job.minutes));
  const skip = <Btn big label={t.noQuestions} color={c.empty} onPress={() => open(job.id)} />;
  const leave = () => { if (failed) app.clearJob(); close(); };
  return (
    <>
      <Top back={t.back} onBack={leave} />
      <Page color={failed ? c.sky : c.mint} foot={<>{failed ? <Btn kind="main" big label={t.again} onPress={again} /> : null}{own ? skip : null}{own && failed ? null : <Btn kind={own ? 'quiet' : 'plain'} big={!own} color={own ? undefined : c.empty} label={t.toTexts} onPress={leave} />}</>}>
        <Art scene={failed ? 'ask' : own ? 'week-38' : 'week-12'} />
        <Title max={44} width={width - 64}>{failed ? (own ? t.noneYet : t.notWorked) : own ? t.ownMaking : t.longMaking}</Title>
        <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
          {failed ? <Text style={[s.bad, s.mid]}>{job.problem}</Text> : null}
          {failed && !own ? null : <Text style={[s.p, s.mid]}>{failed ? t.ownSafe : own ? t.ownWait : t.waitText}</Text>}
        </View>
      </Page>
    </>
  );
}

/** One text: hear or read it, answer, and talk about it. Finished ones open as text with the voice. */
export function TextPage({ app, t, id, hear, close, talk }: { app: AppState; t: T; id: string; /** Without the card in between. */ hear?: boolean; close: () => void; talk: (start: string) => void }) {
  const { width } = useWindowDimensions();
  const k = app.texts.find((x) => x.id === id);
  // Fixed once it is opened, so that questions arriving later do not change the text under the reader.
  const [work, setWork] = useState<{ story: Kept['text']; mode: 'listen' | 'read'; again: boolean } | null>(hear && k ? { story: current(k), mode: 'listen', again: !!k.done } : null);
  const [asking, setAsking] = useState('');
  const [ended, setEnded] = useState(false);
  const [sure, setSure] = useState(false);
  useBack(close);
  if (!k) return null;
  const about = () => { app.closeFree(); talk(freeStart(k.text.title, k.text.lines.map((l) => l.text).join('\n'))); };
  if (asking) return <Feel t={t} done={(f) => { if (f) app.felt(asking, f); setAsking(''); setEnded(true); }} />;
  if (work) {
    return <Understand key={work.story.easier ? 'easier' : 'text'} app={app} t={t} id={k.id} story={work.story} mode={work.mode} again={work.again} own={k.from === 'own'}
      label={work.again ? undefined : work.mode === 'listen' ? t.stepListen : t.stepRead} close={() => setWork(null)}
      simplify={() => app.easierText(k.id)} easier={work.again || !app.apiKey ? undefined : (x) => setWork({ ...work, story: x })}
      done={(e) => { const at = app.finishText(k.id, e); setWork(null); if (k.from === 'own' || e.easier) setEnded(true); else setAsking(at); }} />;
  }
  if (ended) {
    return (
      <>
        <Top />
        <Page color={c.rose} foot={<>{app.apiKey ? <Btn kind="main" big label={t.talkAbout} onPress={about} /> : null}<Btn big label={t.finish} color={c.empty} onPress={close} /></>}>
          <Art scene="ask" />
          <Title max={44} width={width - 64}>{t.whatThink}</Title>
          {k.easy ? <Text style={[s.p, s.mid]}>{t.realNow}</Text> : null}
        </Page>
      </>
    );
  }
  const story = current(k);
  const job = app.job;
  const mine = job?.what === 'own' && job.id === k.id;
  const start = (mode: 'listen' | 'read') => setWork({ story, mode, again: !!k.done });
  return (
    <>
      <Top back={t.back} onBack={close} right={t.min(minutesOf(story, app.level.listen))} />
      <Page color={k.done ? c.sky : c.yellow} foot={k.done ? <><Btn kind="main" big label={t.openText_} onPress={() => start('listen')} />{app.apiKey ? <Btn big label={t.talkAbout} color={c.empty} onPress={about} /> : null}</>
        : <><Btn kind="main" big label={t.stepListen} onPress={() => start('listen')} />{k.from === 'own' ? <Btn big label={t.stepRead} color={c.empty} onPress={() => start('read')} /> : null}</>}>
        <Art scene={k.from === 'own' ? 'read' : 'listen'} />
        <Title max={46} width={width - 64}>{story.title}</Title>
        <Text style={[s.p, s.mid]}>{fromName(t, k)}</Text>
        {k.from === 'own' && !k.done && !story.questions.length && app.apiKey ? (
          <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
            {mine && job.state === 'failed' ? <Text style={[s.bad, s.mid]}>{job.problem}</Text> : null}
            {job?.state === 'busy' ? <Text style={[s.p, s.mid]}>{mine ? t.ownMaking : t.busyOther}</Text> : <Btn label={t.getQuestions} onPress={() => app.prepare(k.id)} />}
          </View>
        ) : null}
        {sure ? <View style={{ alignItems: 'center' }}><Row><Btn label={t.removeSure} onPress={() => { close(); app.dropText(k.id); }} /><Btn label={t.cancel} onPress={() => setSure(false)} /></Row></View> : <Btn kind="quiet" label={t.removeText} onPress={() => setSure(true)} />}
      </Page>
    </>
  );
}

/** All finished texts one after the other, only to listen. */
export function Round({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const { width } = useWindowDimensions();
  const [all] = useState(() => round(app.texts));
  const parts = useMemo(() => all.flatMap((k, n) => [{ text: `${k.text.title}.`, second: false, n }, ...partsOf(k.text).map((p) => ({ text: p.text, second: p.second, n }))]), [all]);
  const reader = useReader(parts);
  const at = reader.at ?? reader.where().line;
  const n = parts[at]?.n ?? 0;
  const on = reader.at !== null;
  useBack(close);
  // Only the time in which something was heard counts.
  const secs = useRef(0);
  useEffect(() => {
    if (!on) return;
    const from = Date.now();
    return () => { secs.current += (Date.now() - from) / 1000; };
  }, [on]);
  const last = useRef(n);
  const skipped = useRef(false);
  useEffect(() => { if (n === last.current + 1 && !skipped.current) app.heardAgain(all[last.current].id); skipped.current = false; last.current = n; }, [n]);
  useEffect(() => { if (reader.heard) app.heardAgain(all[all.length - 1].id); }, [reader.heard]);
  const save = useRef(() => {});
  save.current = () => { if (secs.current >= 20) app.addLog({ kind: 'listen', secs: Math.round(secs.current) }); };
  useEffect(() => { reader.play(); return () => save.current(); }, []);
  const next = parts.findIndex((p) => p.n === n + 1);
  return (
    <>
      <Top back={t.back} onBack={close} right={`${n + 1} / ${all.length}`} />
      <Page color={c.mint} foot={<><Btn kind="main" big label={on ? t.pause : t.hear} onPress={() => (on ? reader.pause() : reader.play())} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Btn big grow tight label={t.bit} color={c.empty} onPress={reader.back} /><Btn big grow tight label={t.nextText} color={c.empty} disabled={next < 0} onPress={() => { skipped.current = true; reader.play(next); }} /></View></>}>
        <Art scene="week-23" />
        <Title max={46} width={width - 64}>{all[n].text.title}</Title>
        <Text accessibilityLiveRegion="polite" style={[s.p, s.mid]}>{reader.failed ? t.noVoice : t.roundText}</Text>
      </Page>
    </>
  );
}
