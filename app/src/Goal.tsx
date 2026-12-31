import { Pressable, Text, useWindowDimensions } from 'react-native';
import { Page, useBack } from './parts';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Title, Top, c, font, s } from './ui';
import { finish, PACES } from './week';

/** How fast to go. The month in which it ends follows from what is really left. */
export function Goal({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const { width } = useWindowDimensions();
  useBack(close);
  const now = new Date();
  const pace = app.settings.pace ?? 5;
  return (
    <>
      <Top back={t.back} onBack={close} />
      <Page color={c.yellow}>
        <Art scene="week-27" min={150} />
        <Title max={42} width={width - 64}>{t.paceTitle}</Title>
        <Text style={[s.p, s.mid]}>{t.paceText}</Text>
        {PACES.map((x) => {
          const on = x === pace;
          const ink = { color: on ? '#FFFFFF' : c.ink };
          return (
            <Pressable key={x} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => app.putSettings({ pace: x })} style={({ pressed }) => [{ minHeight: 72, borderRadius: 28, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.card }, pressed && { transform: [{ scale: 0.98 }] }]}>
              <Text style={[s.p, s.mid, ink, { fontFamily: font.strong }]}>{t[`pace${x}`]}</Text>
              <Text style={[s.p, s.mid, ink]}>{t.finishIn(t.monthYear(finish(app.days, x, now)))}</Text>
            </Pressable>
          );
        })}
        {pace > 5 && app.apiKey ? <Text style={[s.p, s.mid]}>{t.paceCost(app.settings.cap)}</Text> : null}
      </Page>
    </>
  );
}
