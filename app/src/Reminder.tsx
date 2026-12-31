import { useEffect, useState } from 'react';
import { AppState as Phone, Linking, Pressable, Text } from 'react-native';
import { allowed, askAllowed, canRemind, pickTime } from './notify';
import { firstRemind, timeOf, toggleDay } from './remind';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Card, Row, c, font, s } from './ui';

/** The time and the days on which the app speaks up. */
export function Reminder({ app, t }: { app: AppState; t: T }) {
  const { remind, pace = 5 } = app.settings;
  const [ok, setOk] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!canRemind) return;
    const look = () => { allowed().then(setOk, () => {}); };
    look();
    // Back from the phone's settings.
    const sub = Phone.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => sub.remove();
  }, []);
  if (!canRemind) return null;
  const choose = async () => {
    setFailed(false);
    try {
      const r = remind ?? firstRemind(pace);
      const time = await pickTime(r);
      if (!time) return;
      app.putSettings({ remind: { ...r, ...time } });
      setOk(await askAllowed(t));
    } catch { setFailed(true); }
  };
  return (
    <Card>
      <Text accessibilityRole="header" style={s.h}>{t.remind}</Text>
      <Text style={s.soft}>{t.remindText}</Text>
      {remind ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`${timeOf(remind)}. ${t.remindTime}`} onPress={choose} style={({ pressed }) => [{ minHeight: 72, borderRadius: 28, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }, pressed && { transform: [{ scale: 0.98 }] }]}>
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: font.serif, fontSize: 40, lineHeight: 53, color: c.ink }}>{timeOf(remind)}</Text>
          </Pressable>
          <Row>
            {t.weekdays.map((name, i) => {
              const on = remind.days.includes(i);
              return (
                <Pressable key={name} accessibilityRole="checkbox" accessibilityLabel={t.weekdaysLong[i]} accessibilityState={{ checked: on }} onPress={() => app.putSettings({ remind: toggleDay(remind, i) })} style={({ pressed }) => [s.btn, { paddingHorizontal: 10, minWidth: 56 }, on && { backgroundColor: c.ink }, pressed && { transform: [{ scale: 0.97 }] }]}>
                  <Text maxFontSizeMultiplier={1.5} style={[s.btnText, on && { color: '#FFFFFF' }]}>{name}</Text>
                </Pressable>
              );
            })}
          </Row>
          {ok ? null : <><Text style={s.bad}>{t.remindBlocked}</Text><Btn label={t.phoneSettings} onPress={() => { Linking.openSettings().catch(() => {}); }} /></>}
          <Btn kind="quiet" label={t.remindOff} onPress={() => app.putSettings({ remind: undefined })} />
        </>
      ) : <Btn kind="main" label={t.remindOn} onPress={choose} />}
      {failed ? <Text accessibilityLiveRegion="polite" style={s.bad}>{t.remindFail}</Text> : null}
    </Card>
  );
}
