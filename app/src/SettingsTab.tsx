import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text, TextInput } from 'react-native';
import { readBackup, type Backup as File } from './backup';
import { openText } from './files';
import { deleteKey, saveKey } from './store';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Card, Row, Top, c, s } from './ui';

export function SettingsTab({ app, t, close }: { app: AppState; t: T; close: () => void }) {
  const [draft, setDraft] = useState('');
  const [wrong, setWrong] = useState(false);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [close]);
  async function save() {
    const key = draft.trim();
    if (!key.startsWith('sk-ant-')) return setWrong(true);
    await saveKey(key);
    app.setApiKey(key);
    setDraft('');
    setWrong(false);
  }
  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      <Top left={t.back} onLeft={close} right={t.settings} />
      <Card>
        <Text style={s.h}>{t.language}</Text>
        <Row>
          <Btn label="Deutsch" on={app.settings.lang === 'de'} onPress={() => app.putSettings({ lang: 'de' })} />
          <Btn label="Português" on={app.settings.lang === 'pt'} onPress={() => app.putSettings({ lang: 'pt' })} />
        </Row>
      </Card>
      <Card>
        <Text style={s.h}>{t.key}</Text>
        {app.apiKey ? <><Text style={s.soft}>{t.keySaved}</Text><Btn label={t.keyRemove} onPress={async () => { await deleteKey(); app.setApiKey(null); }} /></> : (
          <>
            <Text style={s.soft}>{t.keyHelp}</Text>
            <TextInput accessibilityLabel={t.key} value={draft} onChangeText={setDraft} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="sk-ant-…" placeholderTextColor={c.soft} style={s.input} />
            {wrong ? <Text style={s.bad}>{t.keyWrong}</Text> : null}
            <Btn kind="main" label={t.keySave} disabled={!draft.trim()} onPress={save} />
          </>
        )}
        <Text style={s.soft}>{t.privacy}</Text>
      </Card>
      <Card>
        <Text style={s.h}>{t.spent} US$ {app.spent.toFixed(2)}</Text>
        <Text style={s.soft}>{t.cap}</Text>
        <Row>{[3, 5, 7, 10].map((n) => <Btn key={n} label={`US$ ${n}`} on={app.settings.cap === n} onPress={() => app.putSettings({ cap: n })} />)}</Row>
      </Card>
      <Backup app={app} t={t} />
    </ScrollView>
  );
}

function Backup({ app, t }: { app: AppState; t: T }) {
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const tryIt = async (work: () => Promise<string>) => {
    setNote('');
    try { setNote(await work()); } catch (e) { setNote(`${t.backupFail} ${e instanceof Error ? e.message : String(e)}`); }
  };
  const choose = () => tryIt(async () => { return (await app.chooseFolder()) ? t.backupOk : ''; });
  return (
    <Card>
      <Text style={s.h}>{t.backup}</Text>
      <Text style={s.soft}>{t.backupText}</Text>
      {app.settings.backupAt ? <Text style={s.p}>{t.backupLast} {new Date(app.settings.backupAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</Text> : null}
      {app.settings.backupFailed && !note ? <Text style={s.bad}>{t.backupLost}</Text> : null}
      {file ? (
        <>
          <Text style={s.p}>{t.restoreText(file.items.filter((i) => i.key.startsWith('word:')).length, new Date(file.at).toLocaleDateString('de-DE'))}</Text>
          <Row>
            <Btn label={t.cancel} onPress={() => setFile(null)} />
            <Btn kind="main" label={t.restoreSure} onPress={() => tryIt(async () => { app.restore(file); setFile(null); return t.restored; })} />
          </Row>
        </>
      ) : (
        <Row>
          <Btn kind="main" label={t.backupSave} onPress={() => (app.settings.folder ? setNote(app.saveNow() ? t.backupOk : t.backupLost) : choose())} />
          <Btn label={t.backupOpen} onPress={() => tryIt(async () => {
            const text = await openText();
            if (text === null) return '';
            const found = readBackup(text);
            if (!found) return t.backupBad;
            setFile(found);
            return '';
          })} />
          <Btn label={t.backupFolder} onPress={choose} />
        </Row>
      )}
      {note ? <Text accessibilityLiveRegion="polite" style={s.p}>{note}</Text> : null}
    </Card>
  );
}
