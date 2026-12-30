// Pieces shared by the training screens.
import { useEffect, type ReactNode } from 'react';
import { BackHandler, ScrollView, Text, View } from 'react-native';
import { c, font, s } from './ui';

export function useBack(close: () => void) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [close]);
}
/** The colored card that fills the screen, with the buttons below it. */
export function Page({ color, children, foot, flat, id }: { color: string; children: ReactNode; foot?: ReactNode; flat?: boolean; id?: string }) {
  return (
    <>
      <ScrollView key={id} style={{ flex: 1, marginBottom: foot ? 0 : 14 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.full, { backgroundColor: color }, flat && { paddingBottom: 0 }]}>{children}</ScrollView>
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
export const clock = (secs: number) => `${Math.floor(Math.max(0, secs) / 60)}:${String(Math.max(0, secs) % 60).padStart(2, '0')}`;
