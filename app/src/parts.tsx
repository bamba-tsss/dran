// Pieces shared by the training screens.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { BackHandler, Linking, Pressable, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';
import { TOP } from './level';
import type { T } from './strings';
import { DAYS } from './weak';
import { Art, Btn, c, font, s } from './ui';
import type { Scene } from './cards';
import { getGerman } from './voice';

export function useBack(close: () => void) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [close]);
}
/** The colored card that fills the screen, with the buttons below it. */
export function Page({ color, children, foot, flat, id, y }: { y?: RefObject<number>; color: string; children: ReactNode; foot?: ReactNode; flat?: boolean; id?: string }) {
  // With `y` the page opens where it was left, and remembers how far it was scrolled.
  const view = useRef<ScrollViewInstance>(null);
  const back = useRef(y?.current ?? 0);
  return (
    <>
      <ScrollView key={id} ref={view} scrollEventThrottle={100}
        onScroll={y ? (e) => { if (!back.current) y.current = e.nativeEvent.contentOffset.y; } : undefined}
        onContentSizeChange={() => { if (!back.current) return; view.current?.scrollTo({ y: back.current, animated: false }); back.current = 0; }}
        style={{ flex: 1, marginBottom: foot ? 0 : 14 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.full, { backgroundColor: color }, flat && { paddingBottom: 0 }]}>{children}</ScrollView>
      {foot ? <View style={{ gap: 8, paddingVertical: 12 }}>{foot}</View> : null}
    </>
  );
}
/** German to read or hear, in the serif. */
export const German = ({ children, size = 26, left }: { children: ReactNode; size?: number; left?: boolean }) => (
  <Text maxFontSizeMultiplier={1.3} style={[left ? null : s.mid, { fontFamily: font.serif, color: c.ink, fontSize: size, lineHeight: Math.round(size * 1.34) }]}>{children}</Text>
);
/** Where am I today? One bar per step, dark when done. */
export const Steps = ({ steps }: { steps: { label: string; done: boolean; now: boolean }[] }) => (
  <View accessible accessibilityLabel={steps.map((x) => `${x.label}${x.done ? ' ✓' : ''}`).join(', ')} style={{ flexDirection: 'row', gap: 8 }}>
    {steps.map((x) => (
      <View key={x.label} style={{ flex: 1, gap: 6 }}>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: x.done ? c.ink : c.card }} />
        <Text maxFontSizeMultiplier={1.2} style={[s.mid, { fontFamily: x.now ? font.strong : font.text, fontSize: 15, lineHeight: 20, color: c.ink }]}>{x.label}</Text>
      </View>
    ))}
  </View>
);
/** One line that leads to another page, with a small picture. */
export const Way = ({ scene, color, title, text, go }: { scene: Scene; color: string; title: string; text: string; go: () => void }) => (
  <Pressable accessibilityRole="button" onPress={go} style={({ pressed }) => [{ minHeight: 72, borderRadius: 18, backgroundColor: c.empty, padding: 8, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }, pressed && { transform: [{ scale: 0.98 }] }]}>
    <View style={{ width: 60, height: 60, borderRadius: 14, padding: 3, backgroundColor: color }}><Art scene={scene} min={0} /></View>
    <View style={{ flex: 1 }}>
      <Text style={s.p}>{title}</Text>
      <Text style={s.soft}>{text}</Text>
    </View>
  </Pressable>
);
/** What went wrong, and for the microphone also the way out. */
export function Note({ t, text }: { t: T; text: string }) {
  const [asked, setAsked] = useState(false);
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 10, alignItems: 'center' }}>
      {text ? <Text style={[s.bad, s.mid]}>{text}</Text> : null}
      {text === t.noMic ? <Btn label={t.phoneSettings} onPress={() => { Linking.openSettings().catch(() => {}); }} /> : null}
      {text === t.noGerman ? (asked ? <Text style={[s.p, s.mid]}>{t.gettingGerman}</Text> : <Btn label={t.getGerman} onPress={() => { setAsked(true); getGerman().catch(() => setAsked(false)); }} />) : null}
    </View>
  );
}
const Bars = ({ n, of, off }: { n: number; of: number; off: string }) => (
  <View style={{ flexDirection: 'row', gap: 5 }}>{Array.from({ length: of }, (_, i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < n ? c.ink : off }} />)}</View>
);
/** One skill and its step, without a word about good or bad. */
export const LevelBars = ({ t, name, step, note, strong }: { t: T; name: string; step?: number; note?: string; strong?: boolean }) => (
  <View accessible accessibilityLabel={[name, step ? t.levelOf(step, TOP) : '', note].filter(Boolean).join('. ')} style={{ paddingVertical: 9, gap: 6 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={s.p}>{name}</Text>
      {note ? <Text style={[s.p, { flexShrink: 1, textAlign: 'right' }, strong ? { fontFamily: font.strong } : { color: c.soft }]}>{note}</Text> : null}
    </View>
    {step ? <Bars n={step} of={TOP} off={c.empty} /> : null}
  </View>
);
/** One bar for each day on which it was right. */
export const DayBars = ({ t, n }: { t: T; n: number }) => (
  <View accessible accessibilityLabel={t.weakDays(Math.min(DAYS, n), DAYS)} style={{ gap: 6 }}>
    <Bars n={n} of={DAYS} off={c.card} />
    <Text style={[s.p, s.mid, { fontSize: 16, lineHeight: 22 }]}>{t.weakDays(Math.min(DAYS, n), DAYS)}</Text>
  </View>
);
/** A few words of the text to lean on, for somebody who still needs them. */
export const HelpWords = ({ t, words }: { t: T; words?: string[] }) => (words?.length ? <Text style={[s.p, s.mid]}>{t.helpWords} {words.join(', ')}</Text> : null);
export const clock = (secs: number) => `${Math.floor(Math.max(0, secs) / 60)}:${String(Math.max(0, secs) % 60).padStart(2, '0')}`;
