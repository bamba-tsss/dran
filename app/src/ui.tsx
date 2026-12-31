import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ART, PRINT, YOU } from './art';
import type { Color, Scene } from './cards';

// Dran: one card, one message, one thing to do.
export const c = { bg: '#FFFDF8', card: '#FFFFFF', ink: '#1F1C1A', soft: '#645D57', empty: '#EFEAE1', yellow: '#FFD56B', mint: '#A8E0BD', sky: '#A2D2F4', rose: '#F8C5D6', bad: '#9B1C2A' };
// Serif for titles and German to be learned, the plain one for everything else.
export const font = { serif: 'DranSerif', text: 'DranText', strong: 'DranTextStrong' };

/** A scene as large as the free space allows. Decoration only: the text beside it says the same. */
export function Art({ scene, low, pop, print, min = 110 }: { scene: Scene; print?: boolean; low?: boolean; pop?: boolean; min?: number }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const size = Math.min(box.width, box.height);
  const grow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!pop) return;
    let on = true;
    AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (!on || calm) return;
      grow.setValue(0.8);
      Animated.timing(grow, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
    }, () => {});
    return () => { on = false; };
  }, [pop, scene, grow]);
  return (
    <View onLayout={(e) => setBox(e.nativeEvent.layout)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flex: 1, minHeight: min, alignSelf: 'stretch' }}>
      <Animated.View style={{ position: 'absolute', left: (box.width - size) / 2, top: low ? box.height - size : (box.height - size) / 2, transform: [{ scale: grow }] }}>
        <Image source={(print ? PRINT : ART)[scene]} style={{ width: size, height: size }} />
      </Animated.View>
    </View>
  );
}

type BtnProps = { label: string; onPress: () => void; kind?: 'main' | 'plain' | 'quiet'; big?: boolean; on?: boolean; disabled?: boolean; grow?: boolean; tight?: boolean; color?: string };
export function Btn({ label, onPress, kind = 'plain', big, on, disabled = false, grow, tight, color }: BtnProps) {
  const dark = kind === 'main' || on;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, ...(on === undefined ? {} : { selected: on }) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, kind === 'quiet' && { backgroundColor: 'transparent' }, dark && { backgroundColor: c.ink }, color ? { backgroundColor: color } : null, big && { minHeight: 64, borderRadius: 32 }, tight && { paddingHorizontal: 6 }, grow && { flex: 1 }, disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <Text maxFontSizeMultiplier={1.5} style={[s.btnText, dark && { color: '#FFFFFF' }, big && { fontSize: tight ? 16 : 20, lineHeight: tight ? 20 : 26 }]}>{label}</Text>
    </Pressable>
  );
}
/** A colored part of a page that scrolls. */
export const Card = ({ children, color = c.empty }: { children: ReactNode; color?: string }) => <View style={[s.card, { backgroundColor: color }]}>{children}</View>;
export const Row = ({ children }: { children: ReactNode }) => <View style={s.row}>{children}</View>;
/** The line above a page that is not a tab: one step back on the left, one fact on the right. A result has no way back, only its button. */
export const Top = ({ back, right, onBack }: { back?: string; right?: string; onBack?: () => void }) => (
  <View style={s.top}>
    {onBack ? <Pressable accessibilityRole="button" accessibilityLabel={back} hitSlop={10} onPress={onBack} style={{ minHeight: 48, justifyContent: 'center', flexShrink: 1 }}><Text style={s.p}>‹ {back}</Text></Pressable> : <View />}
    {right ? <Text style={[s.p, { flexShrink: 1, textAlign: 'right' }]}>{right}</Text> : null}
  </View>
);
/** The way to the person's own page, the same from every tab. */
export const ToYou = createContext<{ label: string; go: () => void }>({ label: '', go: () => {} });
/** The line above a tab: its name, one fact, and the person's own page in the corner. */
export function TabTop({ name, fact }: { name: string; fact?: string }) {
  const you = useContext(ToYou);
  return (
    <View style={s.top}>
      <Text accessibilityRole="header" style={[s.p, { fontFamily: font.strong }]}>{name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
        {fact ? <Text style={[s.p, { flexShrink: 1, textAlign: 'right' }]}>{fact}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={you.label} onPress={you.go} style={({ pressed }) => [{ width: 48, height: 48, marginRight: -4, alignItems: 'center', justifyContent: 'center' }, pressed && { transform: [{ scale: 0.94 }] }]}>
          <Image source={YOU} style={{ width: 40, height: 40, borderRadius: 20 }} />
        </Pressable>
      </View>
    </View>
  );
}
/** Android cuts off letters that stick out of their line, and this serif needs 1.3 times its size. */
export const LINE = 1.32;
export const Title = ({ children, max = 54, width }: { children: string; max?: number; width: number }) => {
  const size = fitWord(children, max, width);
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.15} style={{ fontFamily: font.serif, color: c.ink, textAlign: 'center', fontSize: size, lineHeight: Math.ceil(size * LINE), letterSpacing: -size * 0.012 }}>{children}</Text>;
};
/** The largest size at which the longest word still fits on one line (letters are about half as wide as they are tall). */
export const fitWord = (text: string, max: number, width: number) => Math.max(16, Math.min(max, Math.floor(width / (0.46 * Math.max(...text.split(/\s+/).map((x) => x.length))))));

export const s = StyleSheet.create({
  btn: { minHeight: 48, minWidth: 48, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: font.strong, color: c.ink, fontSize: 16, lineHeight: 21, textAlign: 'center' },
  card: { borderRadius: 28, padding: 20, gap: 12 },
  full: { flexGrow: 1, borderRadius: 30, overflow: 'hidden', padding: 18, gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 10 },
  input: { minHeight: 54, borderRadius: 18, borderWidth: 1.5, borderColor: c.ink, paddingHorizontal: 16, paddingVertical: 12, fontFamily: font.text, fontSize: 18, color: c.ink, backgroundColor: c.card },
  h: { fontFamily: font.serif, fontSize: 26, lineHeight: 35, color: c.ink },
  p: { fontFamily: font.text, fontSize: 17, lineHeight: 24, color: c.ink },
  soft: { fontFamily: font.text, fontSize: 16, lineHeight: 22, color: c.soft },
  bad: { fontFamily: font.strong, fontSize: 16, lineHeight: 23, color: c.bad },
  mid: { textAlign: 'center' },
});
