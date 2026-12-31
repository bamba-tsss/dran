import { useState } from 'react';
import { ScrollView, Text, TextInput, useWindowDimensions } from 'react-native';
import type { T } from './strings';
import { freeStart } from './teach';
import type { AppState } from './useApp';
import { Art, Btn, TabTop, Title, c, s } from './ui';
import { donePoints, openPoints } from './weak';

/** An open talk: how it begins, or that it ends now, with its corrections. */
export type Free = { start: string; ending?: boolean };

/** The way into an open talk: straight away, about something, or on from where it stopped. */
export function TalkTab({ app, t, begin, toKey, toWeak }: { app: AppState; t: T; begin: (x: Free) => void; toKey: () => void; toWeak: () => void }) {
  const { width, height } = useWindowDimensions();
  const [topic, setTopic] = useState('');
  const open = !!app.settings.free?.said.length;
  const last = app.me.off ? undefined : app.me.talks.at(-1);
  const weak = openPoints(app.log).length;
  const text = !app.apiKey ? t.talkKey : open ? `„${app.settings.free!.line}“` : last ? `${t.lastTime} ${last.text}` : t.talkText;
  return (
    <>
      <TabTop name={t.talk} />
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.full, { backgroundColor: c.mint }]}>
        <Art scene="week-26" />
        <Title max={open || height < 720 ? 44 : 60} width={width - 64}>{open ? t.talkOpen : t.talkTitle}</Title>
        <Text numberOfLines={app.apiKey ? 3 : undefined} style={[s.p, s.mid]}>{text}</Text>
        {!app.apiKey ? <Btn kind="main" big label={t.keyEnter} onPress={toKey} /> : open ? (
          <><Btn kind="main" big label={t.talkGo} onPress={() => begin({ start: '' })} /><Btn big label={t.talkStop} onPress={() => begin({ start: '', ending: true })} /></>
        ) : (
          <>
            <TextInput accessibilityLabel={t.talkTopic} placeholder={t.talkTopic} placeholderTextColor={c.soft} value={topic} onChangeText={setTopic} maxLength={200} returnKeyType="done" style={s.input} />
            <Btn kind="main" big label={t.start} onPress={() => { app.closeFree(); begin({ start: freeStart(topic) }); }} />
          </>
        )}
        {weak || donePoints(app.log).length ? <Btn kind="quiet" label={weak ? `${t.weakTitle} (${weak})` : t.weakAll} onPress={toWeak} /> : null}
      </ScrollView>
    </>
  );
}
