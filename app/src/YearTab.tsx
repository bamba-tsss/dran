import { useEffect, useState } from 'react';
import { BackHandler, FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { CARDS } from './cards';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, TabTop, Top, c, fitWord, font, s } from './ui';
import { hush, say } from './voice';
import { cardsWon, finish, PARTS, partsThisWeek, place, WEEKS } from './week';
import { Way } from './parts';

/** A card at full size, with its sentence to listen to. */
export function BigCard({ n, t, text, act, close }: { n: number; t: T; text?: string; /** Without it the card is only looked at, and the way back is on top. */ act?: string; close: () => void }) {
  const { width } = useWindowDimensions();
  const card = CARDS[n - 1];
  const [mute, setMute] = useState(false);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => { sub.remove(); hush(); };
  }, [close]);
  return (
    <>
      <Top back={t.back} onBack={act ? undefined : close} right={`${t.cardNo} ${n}`} />
      <ScrollView style={{ flex: 1, marginBottom: 14 }} contentContainerStyle={[s.full, { backgroundColor: c[card.color] }]}>
        <Art scene={card.scene} low={card.scene === 'think'} pop />
        <Title max={60} width={width - 64}>{card.text}</Title>
        {text ? <Text style={[s.p, s.mid]}>{text}</Text> : null}
        {mute ? <Text style={[s.bad, s.mid]}>{t.noVoice}</Text> : null}
        <Btn label={t.hear} onPress={() => { setMute(false); say(card.text, () => setMute(true)); }} />
        {act ? <Btn kind="main" big label={act} onPress={close} /> : null}
      </ScrollView>
    </>
  );
}

// Rows of three. The last two cards share a row, so the year ends wide.
const ROWS = Array.from({ length: Math.ceil(WEEKS / 3) }, (_, r) => CARDS.slice(r * 3, r * 3 + 3).map((card, i) => ({ ...card, n: r * 3 + i + 1 })));

export function YearTab({ app, t, open, goal, report }: { app: AppState; t: T; open: (n: number) => void; goal: () => void; report: () => void }) {
  const { width } = useWindowDimensions();
  const height = Math.round((width - 48) / 3 / 0.72);
  const now = new Date();
  const won = cardsWon(app.days);
  const { card: live, parts, over } = place(app.days);
  const next = CARDS[live - 1];
  const pace = app.settings.pace ?? 5;
  const state = over ? t.daysFull : t.daysLeft(PARTS - parts);
  return (
    <>
      <TabTop name={t.year} fact={t.cardsOf(won, WEEKS)} />
      <FlatList
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
        data={ROWS}
        keyExtractor={(row) => `${row[0].n}`}
        initialNumToRender={5}
        ListFooterComponent={app.log.length ? <Btn big color={c.rose} label={t.reportOpen} onPress={report} /> : undefined}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
          {/* The next card to win, with one bar for each part. */}
          <View accessible accessibilityLabel={`${t.cardNo} ${live}: ${next.text}. ${state}`} style={{ flexDirection: 'row', backgroundColor: c[next.color], borderRadius: 28, overflow: 'hidden', minHeight: 176 }}>
            <View style={{ width: '46%', padding: 8, paddingRight: 0 }}><Art scene={next.scene} low={next.scene === 'think'} /></View>
            <View style={{ flex: 1, padding: 16, justifyContent: 'center', gap: 8 }}>
              <Text style={s.p}>{t.cardNo} {live}</Text>
              <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: font.serif, color: c.ink, fontSize: fitWord(next.text, 30, width * 0.54 - 48), lineHeight: 40 }}>{next.text}</Text>
              <View style={{ flexDirection: 'row', gap: 5, marginTop: 4 }}>
                {Array.from({ length: PARTS }, (_, i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < parts ? c.ink : c.card }} />)}
              </View>
              <Text style={[s.p, { fontSize: 16 }]}>{state}</Text>
            </View>
          </View>
          {over ? null : <Way scene="week-27" color={c.yellow} title={t.finishIn(t.monthYear(finish(app.days, pace, now)))} text={t.paceWeek(partsThisWeek(app.days, now), pace)} go={goal} />}
          </View>
        }
        renderItem={({ item: row }) => (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {row.map(({ n, text, scene, color }) => {
              const mine = n <= won;
              const box = [{ flex: 1, height, borderRadius: 18, overflow: 'hidden' as const, padding: 6, backgroundColor: mine ? c[color] : c.empty }, n === live && !mine && { borderWidth: 3, borderColor: c.ink, padding: 3 }];
              const inside = (
                <>
                  <Art scene={scene} print={!mine} low={scene === 'think'} min={0} />
                  <View style={{ height: 46, justifyContent: 'center' }}>
                    <Text maxFontSizeMultiplier={1} style={[s.mid, { fontFamily: font.serif, fontSize: mine ? 17 : 22, lineHeight: mine ? 23 : 30, color: mine || n === live ? c.ink : c.soft }]}>{mine ? text : n}</Text>
                  </View>
                </>
              );
              return mine
                ? <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${t.cardNo} ${n}: ${text}`} onPress={() => open(n)} style={box}>{inside}</Pressable>
                : <View key={n} accessible accessibilityLabel={`${t.cardNo} ${n}`} style={box}>{inside}</View>;
            })}
          </View>
        )}
      />
    </>
  );
}
