import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Step } from './src/memory';
import { Session } from './src/Session';
import { SettingsTab } from './src/SettingsTab';
import { STRINGS } from './src/strings';
import { Report } from './src/Report';
import { Test } from './src/Test';
import { Today, type Go } from './src/Today';
import { Topic } from './src/Topic';
import { testDue } from './src/plan';
import { Reread, Unit } from './src/Unit';
import { weekOf } from './src/week';
import { c, font, s } from './src/ui';
import { useApp } from './src/useApp';
import { Words } from './src/Words';
import { BigCard, YearTab } from './src/YearTab';

const TABS = ['today', 'words', 'year'] as const;

export default function App() {
  // On an error the phone's own font takes over.
  const [ready, failed] = useFonts({
    [font.serif]: require('./assets/fonts/LibreCaslonCondensed-Medium.ttf'),
    [font.text]: require('./assets/fonts/Figtree-Regular.ttf'),
    [font.strong]: require('./assets/fonts/Figtree-SemiBold.ttf'),
  });
  const app = useApp();
  const t = STRINGS[app.settings.lang];
  const [tab, setTab] = useState<(typeof TABS)[number]>('today');
  const [session, setSession] = useState<{ steps: Step[]; free: boolean } | null>(null);
  const [page, setPage] = useState<'settings' | 'thisWeek' | Go | number | null>(null); // a number is a week card
  const [focus, setFocus] = useState(false);
  const close = useCallback(() => { setSession(null); setTab('today'); }, []);
  const leave = useCallback(() => setPage(null), []);
  const begin = (steps: Step[], free: boolean) => setSession({ steps, free });
  const [again, setAgain] = useState(false);
  const open = (to: Go) => {
    if (to === 'report') app.putSettings({ reportSeen: weekOf(new Date()) - 1 });
    // Fixed when the test opens, because finishing it changes the answer.
    if (to === 'test') setAgain(testDue(app.log, new Date()) === 'again');
    setPage(to);
  };
  if (!ready && !failed) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={{ flex: 1, paddingHorizontal: 14 }}>
            {session ? <Session app={app} t={t} steps={session.steps} free={session.free} close={close} />
              : page === 'settings' ? <SettingsTab app={app} t={t} close={leave} />
              : page === 'topic' ? <Topic app={app} t={t} close={leave} />
              : page === 'unit' ? <Unit app={app} t={t} close={leave} />
              : page === 'reread' ? <Reread app={app} t={t} close={leave} />
              : page === 'test' ? <Test app={app} t={t} again={again} close={leave} />
              : page === 'report' ? <Report app={app} t={t} week={weekOf(new Date()) - 1} close={leave} />
              : page === 'thisWeek' ? <Report app={app} t={t} week={weekOf(new Date())} close={leave} />
              : page ? <BigCard n={page} t={t} act={t.back} close={leave} />
              : tab === 'today' ? <Today app={app} t={t} begin={begin} go={open} toWords={() => { setFocus(true); setTab('words'); }} />
              : tab === 'words' ? <Words app={app} t={t} begin={begin} focus={focus} toSettings={() => { setFocus(false); setPage('settings'); }} />
              : <YearTab app={app} t={t} open={setPage} report={() => setPage('thisWeek')} />}
          </View>
          {session || page ? null : (
            <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
              {TABS.map((x) => (
                <Pressable key={x} accessibilityRole="tab" accessibilityLabel={t[x]} accessibilityState={{ selected: tab === x }} onPress={() => { setFocus(false); setTab(x); }} style={{ flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ borderBottomWidth: 3, borderBottomColor: tab === x ? c.ink : 'transparent', paddingBottom: 2 }}>
                    <Text maxFontSizeMultiplier={1.4} style={[s.p, tab === x ? { fontFamily: font.strong } : { color: c.soft }]}>{t[x]}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
