import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { ABOUT, type About } from './me';
import { useBack } from './parts';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Card, Row, Title, Top, c, s } from './ui';

/** Everything the app has noted about the person, to read, change and delete. `fresh`: straight after the first talk. */
export function AboutMe({ app, t, close, fresh, meet }: { app: AppState; t: T; close: () => void; fresh?: boolean; meet?: () => void }) {
  const { me } = app;
  const { width } = useWindowDimensions();
  const [gone, setGone] = useState(''); // asked once whether to delete it
  const [open, setOpen] = useState('');
  const [draft, setDraft] = useState('');
  const [mother, setMother] = useState(me.mother ?? '');
  const [sure, setSure] = useState(false);
  useBack(open ? () => setOpen('') : close);
  const names: Record<About, string> = { life: t.aboutLife, likes: t.aboutLikes, why: t.aboutWhy, lately: t.aboutLately };
  const edit = (id: string, text: string) => { setGone(''); setOpen(id); setDraft(text); };
  const box = (label: string, save: () => void, remove?: () => void) => (
    <>
      <TextInput accessibilityLabel={label} autoFocus multiline value={draft} onChangeText={setDraft} maxLength={200} style={s.input} />
      <Row>
        <Btn kind="main" label={t.save} disabled={!draft.trim()} onPress={() => { save(); setOpen(''); }} />
        {remove ? <Btn label={gone === open ? t.removeSure : t.removeNote} color={c.card} onPress={() => { if (gone !== open) return setGone(open); remove(); setOpen(''); }} /> : null}
        <Btn label={t.cancel} color={c.card} onPress={() => setOpen('')} />
      </Row>
    </>
  );
  return (
    <>
      <Top back={t.back} onBack={fresh ? undefined : close} />
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
        <Card color={c.rose}>
          <View style={{ height: 180 }}><Art scene="week-15" pop={fresh} /></View>
          <Title max={42} width={width - 68}>{fresh ? t.knowsNow : t.aboutTitle}</Title>
          <Text style={[s.p, s.mid]}>{me.off ? t.aboutOff : me.facts.length ? (fresh ? t.knowsText : t.aboutText) : fresh ? t.knowsNone : t.aboutNone}</Text>
          {!me.off && !me.met && app.apiKey && meet ? <Btn kind="main" big label={t.meetStart} onPress={meet} /> : null}
        </Card>
        {ABOUT.map((a) => (
          <Card key={a}>
            <Text accessibilityRole="header" style={s.h}>{names[a]}</Text>
            {me.facts.filter((f) => f.about === a).map((f) => (open === f.id ? <View key={f.id} style={{ gap: 12 }}>{box(names[a], () => app.editNote(f.id, draft), () => app.dropNote(f.id))}</View> : (
              <Pressable key={f.id} accessibilityRole="button" accessibilityHint={t.change} onPress={() => edit(f.id, f.text)} style={{ minHeight: 48, justifyContent: 'center', borderRadius: 18, backgroundColor: c.card, paddingHorizontal: 16, paddingVertical: 10 }}>
                <Text style={s.p}>{f.text}</Text>
              </Pressable>
            )))}
            {open === a ? box(names[a], () => app.addNote(a, draft)) : <Row><Btn label={t.addNote} color={c.card} onPress={() => edit(a, '')} /></Row>}
          </Card>
        ))}
        {me.talks.length ? (
          <Card>
            <Text accessibilityRole="header" style={s.h}>{t.aboutTalks}</Text>
            {[...me.talks].reverse().map((x) => (
              <View key={x.at} style={{ borderRadius: 18, backgroundColor: c.card, paddingHorizontal: 16, paddingVertical: 10, gap: 6 }}>
                <Text style={s.soft}>{new Date(x.at).toLocaleDateString('de-DE')}</Text>
                <Text style={s.p}>{x.text}</Text>
                <Row><Btn label={gone === x.at ? t.removeSure : t.removeNote} color={c.empty} onPress={() => { if (gone === x.at) app.dropTalk(x.at); setGone(gone === x.at ? '' : x.at); }} /></Row>
              </View>
            ))}
          </Card>
        ) : null}
        {fresh ? null : (
          <Card>
            <Text accessibilityRole="header" style={s.h}>{t.mother}</Text>
            <TextInput accessibilityLabel={t.mother} placeholder={t.motherOther} placeholderTextColor={c.soft} value={mother} onChangeText={setMother} onEndEditing={() => { if (mother.trim()) app.setMother(mother); else setMother(me.mother ?? ''); }} maxLength={40} returnKeyType="done" style={s.input} />
            <Text style={s.soft}>{t.motherText}</Text>
          </Card>
        )}
        {fresh ? null : (
          <Card>
            <Text accessibilityRole="header" style={s.h}>{t.rememberTitle}</Text>
            <Text style={s.soft}>{t.rememberText}</Text>
            <Row><Btn label={t.on} on={!me.off} onPress={() => app.remember(true)} /><Btn label={t.off} on={!!me.off} onPress={() => app.remember(false)} /></Row>
            {me.facts.length + me.talks.length ? <Row><Btn label={sure ? t.wipeSure : t.wipe} color={c.card} onPress={() => { if (sure) app.wipeNotes(); setSure(!sure); }} />{sure ? <Btn label={t.cancel} color={c.card} onPress={() => setSure(false)} /> : null}</Row> : null}
          </Card>
        )}
        {fresh ? <Btn kind="main" big label={t.finish} onPress={close} /> : null}
      </ScrollView>
    </>
  );
}
