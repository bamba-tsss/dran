import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { freeQueue, status, type Filter, type Info, type Step, type Word } from './memory';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Card, Row, Top, c, s } from './ui';
import { useSpokenWord } from './voice';
import { Pick } from './Pick';
import type { Text as Story } from './plan';
import { HEAR, READ } from './startTest';

function AddWord({ app, t, focus }: { app: AppState; t: T; focus: boolean }) {
  const [typed, setTyped] = useState('');
  const [place, setPlace] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const mic = useSpokenWord((g) => (g.length === 1 ? setTyped(g[0]) : setGuesses(g)), (p) => setNote(t[p]));
  function save() {
    if (!typed.trim()) return;
    app.add(typed, place);
    setNote(`${t.saved} ${typed.trim()}`);
    setTyped('');
    setPlace('');
    setGuesses([]);
  }
  return (
    <Card color={c.yellow}>
      <Text accessibilityRole="header" style={s.h}>{t.addTitle}</Text>
      <TextInput autoFocus={focus} accessibilityLabel={t.addWord} placeholder={t.addWord} placeholderTextColor={c.soft} value={typed} onChangeText={(x) => { setTyped(x); setNote(''); }} autoCorrect={false} autoCapitalize="none" returnKeyType="done" onSubmitEditing={save} style={s.input} />
      {guesses.length ? <><Text style={s.p}>{t.which}</Text><Row>{guesses.map((g) => <Btn key={g} label={g} onPress={() => { setTyped(g); setGuesses([]); }} />)}</Row></> : null}
      {typed.trim() ? <TextInput accessibilityLabel={t.addPlace} placeholder={t.addPlace} placeholderTextColor={c.soft} value={place} onChangeText={setPlace} returnKeyType="done" onSubmitEditing={save} style={s.input} /> : null}
      <Row>
        <Btn grow label={mic.on ? t.stop : t.speak} on={mic.on} onPress={() => { setNote(''); setGuesses([]); if (mic.on) mic.stop(); else mic.start(); }} />
        <Btn grow kind="main" label={t.add} disabled={!typed.trim()} onPress={save} />
      </Row>
      {mic.on || note ? <Text style={s.p} accessibilityLiveRegion="polite">{mic.on ? t.listening : note}</Text> : null}
    </Card>
  );
}

function FlashCards({ app, t, begin }: { app: AppState; t: T; begin: (steps: Step[], free: boolean) => void }) {
  const [filter, setFilter] = useState<Filter>('mixed');
  const now = new Date();
  if (!freeQueue(app.words, 'mixed', now).length) return null;
  const cards = freeQueue(app.words, filter, now);
  return (
    <Card color={c.sky}>
      <Text accessibilityRole="header" style={s.h}>{t.cards}</Text>
      <Text style={s.p}>{t.cardsHelp}</Text>
      <Row>{(['mixed', 'week', 'hard'] as const).map((f) => <Btn key={f} label={t[f]} on={filter === f} onPress={() => setFilter(f)} />)}</Row>
      {cards.length ? <Btn kind="main" label={`${t.start} (${cards.length})`} onPress={() => begin(cards, true)} /> : <Text style={s.p}>{t.noCards}</Text>}
    </Card>
  );
}

const Field = ({ label, value, set }: { label: string; value: string; set: (v: string) => void }) => (
  <View style={{ gap: 4 }}><Text style={s.soft}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={set} autoCorrect={false} multiline style={s.input} /></View>
);

function Detail({ app, t, w, close }: { app: AppState; t: T; w: Word; close: () => void }) {
  const [typed, setTyped] = useState(w.typed);
  const [form, setForm] = useState({ word: w.info?.word ?? w.typed, german: w.info?.german ?? '', portuguese: w.info?.portuguese ?? '', sentence: w.info?.sentences[0].text ?? '', hit: w.info?.sentences[0].hit ?? '' });
  const [sure, setSure] = useState(false);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [close]);
  const f = (k: keyof typeof form) => ({ value: form[k], set: (v: string) => setForm({ ...form, [k]: v }) });
  const ready = Object.values(form).every((v) => v.trim());
  const fits = !form.hit.trim() || !form.sentence.trim() || form.sentence.includes(form.hit.trim());
  function save() {
    const info: Info = { word: form.word.trim(), plural: w.info?.plural ?? '', german: form.german.trim(), portuguese: form.portuguese.trim(), sentences: [{ text: form.sentence.trim(), hit: form.hit.trim() }, ...(w.info?.sentences.slice(1) ?? [])] };
    app.setInfo(w, info);
    close();
  }
  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      <Top left={t.back} onLeft={close} />
      <Card>
        <Field label={t.fixTyped} value={typed} set={setTyped} />
        {w.place ? <Text style={s.soft}>{w.place}</Text> : null}
        <Btn label={t.askAgain} disabled={!app.apiKey || !typed.trim()} onPress={() => { app.edit(w, typed); close(); }} />
      </Card>
      <Card>
        <Text style={s.h}>{t.byHand}</Text>
        <Field label={t.word} {...f('word')} />
        <Field label={t.german} {...f('german')} />
        <Field label={t.portuguese} {...f('portuguese')} />
        <Field label={t.sentence} {...f('sentence')} />
        <Field label={t.hit} {...f('hit')} />
        {!fits ? <Text style={s.bad}>{t.hitWrong}</Text> : null}
        <Btn kind="main" label={t.save} disabled={!ready || !fits} onPress={save} />
      </Card>
      <Btn kind="quiet" label={sure ? t.removeSure : t.remove} onPress={() => { if (sure) { app.remove(w.id); close(); } else setSure(true); }} />
    </ScrollView>
  );
}

export function Words({ app, t, begin, focus, toSettings }: { app: AppState; t: T; begin: (steps: Step[], free: boolean) => void; focus: boolean; toSettings: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  // Texts already heard or read, the latest first.
  const read = [
    ...[HEAR, READ].filter((_, i) => app.log.some((e) => e.test && e.kind === (i ? 'read' : 'listen'))),
    ...(app.pack ? app.pack.texts.slice(0, app.pack.done.length + (app.pack.half ? 1 : 0)) : []),
  ].reverse();
  if (story) return <Pick app={app} t={t} story={story} back done={() => setStory(null)} />;
  const open = app.words.find((w) => w.id === openId);
  if (open) return <Detail app={app} t={t} w={open} close={() => setOpenId(null)} />;
  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      <View style={s.top}>
        <Text style={s.p}>{app.words.length} {t.words}</Text>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={toSettings} style={{ minHeight: 48, justifyContent: 'center' }}><Text style={s.p}>{t.settings}</Text></Pressable>
      </View>
      <AddWord app={app} t={t} focus={focus} />
      {app.waiting ? (
        <Card color={c.rose}>
          <Text style={s.p}>{app.filling ? t.filling : `${t.waitingFill} ${app.waiting}`}</Text>
          {app.problem && !app.filling ? <Text style={s.bad}>{app.problem}</Text> : null}
          {!app.apiKey ? <><Text style={s.p}>{t.needKey}</Text><Btn label={t.settings} onPress={toSettings} /></> : !app.filling ? <Btn label={t.fillNow} onPress={app.fill} /> : null}
        </Card>
      ) : null}
      <FlashCards app={app} t={t} begin={begin} />
      {read.length ? (
        <Card color={c.mint}>
          <Text accessibilityRole="header" style={s.h}>{t.fromTexts}</Text>
          <Text style={s.p}>{t.fromTextsHelp}</Text>
          {read.map((x) => <Btn key={x.title} label={x.title} onPress={() => setStory(x)} />)}
        </Card>
      ) : null}
      {app.words.length ? (
        <View style={{ paddingHorizontal: 10 }}>
          {[...app.words].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).map((w) => (
            <Pressable key={w.id} accessibilityRole="button" onPress={() => setOpenId(w.id)} style={({ pressed }) => [{ paddingVertical: 12 }, pressed && { opacity: 0.5 }]}>
              <Text style={s.h}>{w.info?.word ?? w.typed}</Text>
              <Text style={s.soft}>{w.info ? w.info.portuguese : w.unclear ? t.unclear : t.noMeaning}</Text>
              {w.info ? <Text style={s.soft}>{t[status(w)]}{w.forgot ? `, ${t.forgot} ${w.forgot}` : ''}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
