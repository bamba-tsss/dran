import { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import type { Scene } from './cards';
import { checkSpelling, follow, sentenceFor, type Grade, type Sentence, type Step, type Word } from './memory';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, fitWord, font, s } from './ui';
import { hush, say } from './voice';
import { cardsWon, PARTS } from './week';
import { CARDS } from './cards';
import { BigCard } from './YearTab';

const PICTURE: Record<Step['kind'], Scene> = { meet: 'speak', read: 'think', listen: 'listen', recall: 'ask', write: 'listen' };

function Line({ of, size, mark }: { of: Sentence; size: number; mark?: boolean }) {
  const i = of.text.indexOf(of.hit);
  return (
    <Text maxFontSizeMultiplier={1.3} style={[s.mid, { fontFamily: font.serif, color: c.ink, fontSize: size, lineHeight: Math.round(size * 1.34) }]}>
      {of.text.slice(0, i)}<Text style={mark ? { backgroundColor: c.card } : { textDecorationLine: 'underline' }}>{of.hit}</Text>{of.text.slice(i + of.hit.length)}
    </Text>
  );
}

export function Session({ app, t, steps, free, close }: { app: AppState; t: T; steps: Step[]; free: boolean; close: () => void }) {
  const [queue, setQueue] = useState(steps);
  const [first, setFirst] = useState<Record<string, Grade>>({});
  const [turned, setTurned] = useState(false);
  const [typed, setTyped] = useState('');
  const [ended, setEnded] = useState(false);
  const [mute, setMute] = useState(false);
  const [prize, setPrize] = useState(false);
  const [daysBefore] = useState(app.days.done.length);
  const began = useRef(Date.now());
  const logged = useRef(false);
  const { width } = useWindowDimensions();

  const step = queue[0];
  const live = app.words.find((w) => w.id === step?.id);
  // Freeze the card: grading changes the word, which must not swap the sentence on screen.
  const [shown, setShown] = useState<{ step: Step; w: Word; line: Sentence } | null>(null);
  if (step && live?.info && shown?.step !== step) setShown({ step, w: live, line: sentenceFor(live, step.side, step.kind === 'meet') });

  // A failure can be reported late, when the next card is already open: only the latest one counts.
  const spoken = useRef(0);
  const speak = (text: string) => { const mine = ++spoken.current; setMute(false); say(text, () => { if (mine === spoken.current) setMute(true); }); };
  useEffect(() => {
    if (!shown || ended) return;
    if (shown.step.kind === 'meet') speak(`${shown.w.info!.word}. ${shown.line.text}`);
    if (shown.step.kind === 'listen' || shown.step.kind === 'write') speak(shown.line.text);
  }, [shown, ended]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => { sub.remove(); hush(); };
  }, [close]);

  // The time goes into the week's minutes, once, however the session ends.
  const count = useRef(0);
  useEffect(() => () => {
    if (logged.current || !count.current) return;
    logged.current = true;
    app.addLog({ kind: 'words', secs: Math.min(count.current * 60, Math.round((Date.now() - began.current) / 1000)) });
  }, []);

  function answer(grade: Grade | null) {
    if (!step) return;
    hush();
    if (grade) {
      count.current++;
      app.grade(step, grade, free);
      if (!step.retry) setFirst((f) => ({ ...f, [step.id]: grade }));
    }
    setQueue((q) => follow(q.slice(1), step, grade));
    setTurned(false);
    spoken.current++;
    setMute(false);
    setTyped('');
  }
  function turn() {
    setTurned(true);
    if (shown && shown.step.kind !== 'listen') speak(shown.step.kind === 'read' ? shown.line.text : `${shown.w.info!.word}. ${shown.line.text}`);
  }

  if (!step || ended || !shown) {
    const missed = Object.entries(first).filter(([, g]) => g !== 'yes').map(([id]) => app.words.find((w) => w.id === id)?.info?.word).filter((w) => w !== undefined);
    const total = Object.keys(first).length;
    const counted = app.days.done.length > daysBefore;
    const card = Math.ceil(app.days.done.length / PARTS);
    const won = counted && cardsWon(app.days) > Math.floor(daysBefore / PARTS);
    if (prize) return <BigCard n={cardsWon(app.days)} t={t} text={t.wonCard} act={t.finish} close={close} />;
    return (
      <>
        <Top right={counted && card <= CARDS.length ? t.dayDone(card, app.days.done.length - (card - 1) * PARTS) : undefined} />
        <ScrollView style={{ flex: 1, marginBottom: 14 }} contentContainerStyle={[s.full, { backgroundColor: c.rose }]}>
          <Art scene={counted ? 'lift' : 'read'} pop={counted} />
          <Title max={58} width={width - 64}>{total ? t.knownTitle(total - missed.length, total) : t.finish}</Title>
          {counted ? <Text style={[s.p, s.mid]}>{t.counted}</Text> : null}
          {missed.length ? <Text style={[s.p, s.mid]}>{t.keepOn(missed)}</Text> : null}
          <Btn kind="main" big label={won ? t.toCard : t.finish} onPress={won ? () => setPrize(true) : close} />
        </ScrollView>
      </>
    );
  }

  const { w, line } = shown;
  const info = w.info!;
  const kind = shown.step.kind;
  const open = turned || kind === 'meet';
  const wrote = kind === 'write' && typed.trim() ? checkSpelling(typed, info.word) : null;
  const size = fitWord(line.text, line.text.length > 90 ? 28 : line.text.length > 55 ? 34 : 42, width - 64);
  // Every answer is kept already. Only a day that was won meanwhile is still shown.
  const stop = () => { hush(); if (app.days.done.length > daysBefore) setEnded(true); else close(); };
  return (
    <>
      <Top back={t.back} onBack={stop} right={`${t.left} ${queue.length}`} />
      <ScrollView key={`${shown.step.id}${kind}${queue.length}${open}`} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.full, { backgroundColor: kind === 'meet' ? c.mint : c.sky }, !open && { paddingBottom: 0 }]}>
        {!open || kind === 'meet' ? <Text style={[s.p, s.mid]}>{t[kind]}</Text> : null}
        {open ? (
          <>
            <View style={{ flexGrow: 1, justifyContent: 'center', gap: 10 }}>
              <Title max={68} width={width - 64}>{info.word}</Title>
              {info.plural ? <Text style={[s.p, s.mid]}>{t.plural} {info.plural}</Text> : null}
              {wrote ? <Text style={[wrote === 'yes' ? s.p : s.bad, s.mid]}>{t.youWrote} {typed.trim()}</Text> : null}
              <Text style={[s.p, s.mid, { fontSize: 20, lineHeight: 28 }]}>{info.german}</Text>
              <Text style={[s.p, s.mid]}>{info.portuguese}</Text>
            </View>
            <Line of={line} size={Math.min(30, size)} />
            <View style={{ alignItems: 'center', paddingBottom: 6 }}><Btn label={t.hear} onPress={() => speak(line.text)} /></View>
            {mute ? <Text style={[s.bad, s.mid]}>{t.noVoice}</Text> : null}
          </>
        ) : (
          <>
            {kind === 'read' ? <Line of={line} size={size} mark /> : null}
            {kind === 'recall' ? <><Title max={44} width={width - 64}>{info.portuguese}</Title><Text style={[s.p, s.mid]}>{info.german}</Text></> : null}
            {kind === 'listen' || kind === 'write' ? <View style={{ alignItems: 'center' }}><Btn label={t.hear} onPress={() => speak(line.text)} /></View> : null}
            {kind === 'write' ? <TextInput accessibilityLabel={t.typeHere} placeholder={t.typeHere} placeholderTextColor={c.soft} value={typed} onChangeText={setTyped} autoCorrect={false} autoComplete="off" autoCapitalize="none" returnKeyType="done" onSubmitEditing={turn} style={s.input} /> : null}
            {mute ? <Text style={[s.bad, s.mid]}>{t.noVoice}</Text> : null}
            <Art scene={PICTURE[kind]} low />
          </>
        )}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 12 }}>
        {kind === 'meet' ? <Btn kind="main" big grow label={t.next} onPress={() => answer(null)} /> : !open ? <Btn kind="main" big grow label={t.turn} onPress={turn} />
          : ([['no', c.rose], ['almost', c.yellow], ['yes', c.mint]] as const).map(([g, color]) => <Btn key={g} grow tight big color={color} label={t[g]} onPress={() => answer(g)} />)}
      </View>
    </>
  );
}
