import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { playRecording, stopRecording } from './files';
import { German, LevelBars, Page, useBack } from './parts';
import { levels, SKILLS } from './level';
import { keepers, sums, type Entry } from './plan';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Title, Top, c, font, s } from './ui';
import { hush, say } from './voice';
import { weekAt } from './week';

const NAMES = { listen: 'stepListen', read: 'stepRead', speak: 'stepSpeak', write: 'stepWrite' } as const;
/** A week in numbers next to the week before. The code counts; nobody judges. */
export function Report({ app, t, week, close }: { app: AppState; t: T; week: number; close: () => void }) {
  const { width } = useWindowDimensions();
  const [gone, setGone] = useState(false);
  useBack(close);
  useEffect(() => () => { hush(); stopRecording(); }, []);
  const entries = (n: number) => app.log.filter((e) => !e.test && weekAt(e.at) === n);
  const days = (n: number) => app.days.done.filter((k) => weekAt(`${k}T12:00:00`) === n).length;
  const used = (n: number) => app.words.filter((w) => w.used && weekAt(w.used) === n).length;
  const [a, b] = [sums(entries(week)), sums(entries(week - 1))];
  const percent = (n: number | null) => (n === null ? null : `${n} %`);
  const earlier = entries(week - 1).length > 0;
  const rows: [string, string | number | null, string | number | null][] = [
    [t.rDays, days(week), days(week - 1)], [t.rMinutes, a.minutes, b.minutes], [t.rListen, percent(a.listen), percent(b.listen)], [t.rGot, percent(a.got), percent(b.got)], [t.rRead, percent(a.readRight), percent(b.readRight)], [t.rUnsure, a.unsure, b.unsure],
    [t.rReadPace, a.read, b.read], [t.rSpeak, a.speak, b.speak], [t.rWrite, a.write, b.write], [t.rUsed, used(week), used(week - 1)],
  ];
  const keep = keepers(entries(week));
  const tests = (['speak', 'write'] as const).map((kind) => { const all = app.log.filter((e) => e.test && e.kind === kind && e.text); return { kind, first: all[0] as Entry | undefined, last: all.length > 1 ? all.at(-1) : undefined }; }).filter((x) => x.first);
  // Up to the end of the week shown, next to the end of the week before.
  const until = (n: number) => levels(app.log.filter((e) => weekAt(e.at) <= n));
  const [then, prior] = [until(week), until(week - 1)];
  const play = (uri: string) => { setGone(false); hush(); playRecording(uri).catch(() => setGone(true)); };
  return (
    <>
      <Top back={t.back} onBack={close} right={week > 0 ? `${t.weekNo} ${week}` : undefined} />
      <Page color={c.rose}>
        <Title max={48} width={width - 64}>{t.report}</Title>
        <View style={{ borderRadius: 22, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 8 }}>
          {rows.map(([name, now, before]) => (
            <View key={name} accessible style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingVertical: 9 }}>
              <Text style={[s.p, { flex: 1 }]}>{name}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: font.serif, fontSize: 26, lineHeight: 35, color: c.ink }}>{now ?? '–'}</Text>
                {earlier ? <Text style={[s.soft, { fontSize: 14, lineHeight: 18 }]}>{t.before} {before ?? '–'}</Text> : null}
              </View>
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" style={s.h}>{t.levelTitle}</Text>
        <View style={{ borderRadius: 22, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 8 }}>
          {SKILLS.map((k) => (
            <LevelBars key={k} t={t} name={t[NAMES[k]]} step={then[k]} note={t.levelMove(then[k] - prior[k])} strong={then[k] !== prior[k]} />
          ))}
        </View>
        <Text style={s.p}>{t.levelText}</Text>
        {keep.length ? <Text accessibilityRole="header" style={s.h}>{t.keepTitle}</Text> : null}
        {keep.map((p, i) => <View key={i} style={{ borderRadius: 22, backgroundColor: c.card, padding: 16, gap: 8 }}><German left size={23}>{p.natural}</German><View style={{ flexDirection: 'row' }}><Btn color={c.empty} label={t.hear} onPress={() => { stopRecording(); say(p.natural); }} /></View></View>)}
        {tests.length ? <Text accessibilityRole="header" style={s.h}>{t.compare}</Text> : null}
        {tests.map(({ kind, first, last }) => [first, last].map((e, i) => (e ? (
          <View key={kind + i} style={{ borderRadius: 22, backgroundColor: c.card, padding: 16, gap: 8 }}>
            <Text style={[s.p, { fontFamily: font.strong }]}>{kind === 'speak' ? t.stepSpeak : t.stepWrite} · {i ? t.now : t.first} · {new Date(e.at).toLocaleDateString('de-DE')}</Text>
            <Text style={s.p}>{kind === 'speak' ? t.perMin(e.wpm ?? 0) : t.wordsOf(e.words ?? 0, 0)}</Text>
            <Text style={s.soft}>{e.text}</Text>
            {e.uri ? <View style={{ flexDirection: 'row' }}><Btn color={c.empty} label={t.playRec} onPress={() => play(e.uri!)} /></View> : null}
          </View>
        ) : null)))}
        {gone ? <Text style={s.bad}>{t.noRec}</Text> : null}
      </Page>
    </>
  );
}
