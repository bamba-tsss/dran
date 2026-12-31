import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useEffect } from 'react';
import { Fix } from './Better';
import { DayBars, Page, useBack } from './parts';
import type { T } from './strings';
import { practiseStart } from './teach';
import type { AppState } from './useApp';
import { Art, Btn, Card, Title, Top, c, s } from './ui';
import { hush } from './voice';
import { donePoints, openPoints } from './weak';

/** What keeps going wrong, as sentences, until it was right on three different days. */
export function WeakPoints({ app, t, close, talk }: { app: AppState; t: T; close: () => void; talk: (start: string) => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  useEffect(() => hush, []);
  const [open, done] = [openPoints(app.log), donePoints(app.log)];
  const go = (start: string) => { app.closeFree(); talk(start); };
  if (!open.length && !done.length) {
    return (
      <>
        <Top back={t.back} onBack={close} />
        <Page color={c.mint}><Art scene="week-20" /><Title max={48} width={width - 64}>{t.weakNone}</Title><Text style={[s.p, s.mid]}>{t.weakNoneText}</Text></Page>
      </>
    );
  }
  return (
    <>
      <Top back={t.back} onBack={close} right={open.length ? t.weakOpen(open.length) : undefined} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
        <Card color={c.rose}>
          <View style={{ height: 180 }}><Art scene="week-20" /></View>
          <Title max={44} width={width - 68}>{open.length ? t.weakTitle : t.weakAll}</Title>
          {open.length ? <Text style={[s.p, s.mid]}>{app.apiKey ? t.weakText : t.talkKey}</Text> : null}
        </Card>
        {open.map((w, i) => (
          <Card key={w.id} color={i ? c.empty : c.yellow}>
            <Fix t={t} p={{ said: w.said, natural: w.right, wrong: true }} />
            <DayBars t={t} n={w.days.length} />
            {app.apiKey ? <Btn kind={i ? 'plain' : 'main'} big label={t.weakGo} onPress={() => go(practiseStart(w))} /> : null}
          </Card>
        ))}
        {done.length ? (
          <View style={{ gap: 8, paddingHorizontal: 10, paddingTop: 8 }}>
            <Text accessibilityRole="header" style={s.h}>{t.weakDone}</Text>
            {done.map((w) => <Text key={w.id} style={s.p}>{w.right}</Text>)}
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}
