// Pieces shared by the training screens.
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { BackHandler, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';
import type { T } from './strings';
import { c, font, s } from './ui';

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
/** A few words of the text to lean on, for somebody who still needs them. */
export const HelpWords = ({ t, words }: { t: T; words?: string[] }) => (words?.length ? <Text style={[s.p, s.mid]}>{t.helpWords} {words.join(', ')}</Text> : null);
export const clock = (secs: number) => `${Math.floor(Math.max(0, secs) / 60)}:${String(Math.max(0, secs) % 60).padStart(2, '0')}`;
