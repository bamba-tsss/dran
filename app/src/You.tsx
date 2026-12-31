import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { readBackup, type Backup as File } from './backup';
import { openText } from './files';
import { deleteKey } from './store';
import type { T } from './strings';
import type { AppState } from './useApp';
import { useBack, Way } from './parts';
import { Art, Btn, Card, Row, Title, Top, c, s } from './ui';
import { openPoints } from './weak';
import { finish, partsThisWeek, weekOf } from './week';
import { Reminder } from './Reminder';
import { APP_LANGUAGES, KeyField, useKey } from './Welcome';

/** The person's own page: what the app knows about them, and every setting. Reached from the corner of every tab. */
export function You({ app, t, close, go }: { app: AppState; t: T; close: () => void; go: (to: 'about' | 'weak' | 'thisWeek' | 'goal') => void }) {
  const key = useKey(app);
  const { width } = useWindowDimensions();
  const weak = openPoints(app.log).length;
  useBack(close);
  const keyCard = (
      <Card>
        <Text accessibilityRole="header" style={s.h}>{t.key}</Text>
        {app.apiKey ? <><Text style={s.soft}>{t.keySaved}</Text><Btn label={t.keyRemove} onPress={async () => { await deleteKey(); app.setApiKey(null); }} /></> : (
          <>
            <Text style={s.soft}>{t.keyHelp}</Text>
            <KeyField t={t} k={key} />
            <Btn kind="main" label={t.keySave} disabled={!key.draft.trim()} onPress={key.save} />
          </>
        )}
        <Text style={s.soft}>{t.privacy}</Text>
      </Card>
  );
  return (
    <>
    <Top back={t.back} onBack={close} />
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      <Card color={c.mint}>
        <View style={{ height: 170 }}><Art scene="walk" /></View>
        <Title max={48} width={width - 68}>{t.youTitle}</Title>
      </Card>
      {/* Without a key almost nothing works, so it comes first. */}
      {app.apiKey ? null : keyCard}
      <Way scene="week-15" color={c.rose} title={t.aboutTitle} text={app.me.off ? t.aboutOff : t.notes(app.me.facts.length)} go={() => go('about')} />
      <Way scene="week-20" color={c.yellow} title={t.weakTitle} text={weak ? t.weakOpen(weak) : t.weakNone} go={() => go('weak')} />
      {app.log.length ? <Way scene="week-39" color={c.sky} title={t.report} text={`${t.weekNo} ${weekOf(new Date())}`} go={() => go('thisWeek')} /> : null}
      <Way scene="week-27" color={c.mint} title={t.finishIn(t.monthYear(finish(app.days, app.settings.pace ?? 5, new Date())))} text={t.paceWeek(partsThisWeek(app.days, new Date()), app.settings.pace ?? 5)} go={() => go('goal')} />
      <Text accessibilityRole="header" style={[s.h, { paddingHorizontal: 10, paddingTop: 8 }]}>{t.settings}</Text>
      <Reminder app={app} t={t} />
      <Card>
        <Text accessibilityRole="header" style={s.h}>{t.language}</Text>
        <Row>
          {APP_LANGUAGES.map(([l, name]) => <Btn key={l} label={name} on={app.settings.lang === l} onPress={() => app.putSettings({ lang: l })} />)}
        </Row>
      </Card>
      {app.apiKey ? keyCard : null}
      <Card>
        <Text accessibilityRole="header" style={s.h}>{t.spent} US$ {app.spent.toFixed(2)}</Text>
        <Text style={s.soft}>{t.cap}</Text>
        <Row>{[3, 5, 7, 10].map((n) => <Btn key={n} label={`US$ ${n}`} on={app.settings.cap === n} onPress={() => app.putSettings({ cap: n })} />)}</Row>
      </Card>
      <Backup app={app} t={t} />
    </ScrollView>
    </>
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
      <Text accessibilityRole="header" style={s.h}>{t.backup}</Text>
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
