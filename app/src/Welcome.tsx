import { useState } from 'react';
import { Linking, Text, TextInput, useWindowDimensions } from 'react-native';
import { readBackup } from './backup';
import type { Lang } from './claude';
import { openText } from './files';
import { Page, useBack } from './parts';
import { saveKey } from './store';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Art, Btn, Title, Top, c, s } from './ui';

export const APP_LANGUAGES: [Lang, string][] = [['de', 'Deutsch'], ['en', 'English'], ['pt', 'Português']];
const MOTHERS: Record<Lang, string[]> = { de: ['English', 'Português (Brasil)', 'Español'], en: ['English', 'Português (Brasil)', 'Español'], pt: ['Português (Brasil)', 'English', 'Español'] };

/** Typing and keeping the Claude key, here and in the settings. */
export function useKey(app: AppState, then?: () => void) {
  const [draft, setDraft] = useState('');
  const [wrong, setWrong] = useState<'' | 'keyWrong' | 'keyFail'>('');
  const save = async () => {
    const key = draft.trim();
    if (!key.startsWith('sk-ant-')) return setWrong('keyWrong');
    try { await saveKey(key); } catch { return setWrong('keyFail'); }
    app.setApiKey(key);
    setDraft('');
    setWrong('');
    then?.();
  };
  return { draft, wrong, save, type: (x: string) => { setDraft(x); setWrong(''); } };
}
export const KeyField = ({ t, k }: { t: T; k: ReturnType<typeof useKey> }) => (
  <>
    <TextInput accessibilityLabel={t.key} value={k.draft} onChangeText={k.type} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="sk-ant-…" placeholderTextColor={c.soft} style={s.input} />
    {k.wrong ? <Text accessibilityLiveRegion="polite" style={s.bad}>{t[k.wrong]}</Text> : null}
  </>
);

/** Which language are new words translated into? */
export function Mother({ t, lang, pick }: { t: T; lang: Lang; pick: (x: string) => void }) {
  const { width } = useWindowDimensions();
  const [other, setOther] = useState('');
  return (
    <Page color={c.sky} foot={other.trim() ? <Btn kind="main" big label={t.next} onPress={() => pick(other)} /> : undefined}>
      <Art scene="week-16" />
      <Title max={42} width={width - 64}>{t.mother}</Title>
      <Text style={[s.p, s.mid]}>{t.motherText}</Text>
      {MOTHERS[lang].map((x) => <Btn key={x} big label={x} onPress={() => pick(x)} />)}
      <TextInput accessibilityLabel={t.motherOther} placeholder={t.motherOther} placeholderTextColor={c.soft} value={other} onChangeText={setOther} maxLength={40} returnKeyType="done" style={s.input} />
    </Page>
  );
}

/** Four cards for somebody who has just installed the app. It goes on at the card where it was left. */
export function Welcome({ app, t }: { app: AppState; t: T }) {
  const { width } = useWindowDimensions();
  const at = app.settings.welcome ?? 0;
  const go = (n: number) => app.putSettings({ welcome: n });
  const [problem, setProblem] = useState('');
  const key = useKey(app, app.begin);
  const top = <Top back={t.back} onBack={at ? () => go(at - 1) : undefined} right={`${at + 1} / 4`} />;
  if (at === 0) {
    return (
      <>
        {top}
        <Page color={c.yellow}>
          <Art scene="week-36" />
          <Title max={46} width={width - 64}>{t.language}</Title>
          <Text style={[s.p, s.mid]}>{t.langText}</Text>
          {APP_LANGUAGES.map(([l, name]) => <Btn key={l} big label={name} onPress={() => app.putSettings({ lang: l, welcome: 1 })} />)}
        </Page>
      </>
    );
  }
  if (at === 1) return <><Back to={() => go(0)} />{top}<Mother t={t} lang={app.settings.lang} pick={(x) => { app.setMother(x); go(2); }} /></>;
  if (at === 2) {
    const restore = async () => {
      setProblem('');
      try {
        const text = await openText();
        if (text === null) return;
        const file = readBackup(text);
        if (!file) return setProblem(t.backupBad);
        app.restore(file);
        // A backup never holds the key.
        if (!app.apiKey) go(3);
      } catch (e) { setProblem(`${t.backupFail} ${e instanceof Error ? e.message : String(e)}`); }
    };
    return (
      <>
        <Back to={() => go(1)} />
        {top}
        <Page color={c.mint} foot={<><Btn kind="main" big label={t.next} onPress={() => go(3)} /><Btn kind="quiet" label={t.restoreIt} onPress={restore} /></>}>
          <Art scene="walk" />
          <Title max={60} width={width - 64}>{t.whatTitle}</Title>
          <Text style={[s.p, s.mid]}>{t.whatText}</Text>
          {problem ? <Text accessibilityLiveRegion="polite" style={[s.bad, s.mid]}>{problem}</Text> : null}
        </Page>
      </>
    );
  }
  return (
    <>
      <Back to={() => go(2)} />
      {top}
      <Page color={c.yellow} foot={<>{key.draft.trim() ? <Btn kind="main" big label={t.keySave} onPress={key.save} /> : <Btn kind="main" big label={t.keyMake} onPress={() => { Linking.openURL('https://platform.claude.com/settings/keys').catch(() => {}); }} />}<Btn kind="quiet" label={t.keyLater} onPress={app.begin} /></>}>
        <Art scene="week-28" />
        <Title max={42} width={width - 64}>{t.key}</Title>
        <Text style={[s.p, s.mid]}>{t.keyText}</Text>
        <KeyField t={t} k={key} />
        <Text style={[s.p, s.mid, { fontSize: 16, lineHeight: 22 }]}>{t.keyPrivacy}</Text>
      </Page>
    </>
  );
}
function Back({ to }: { to: () => void }) { useBack(to); return null; }
