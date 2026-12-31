import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AboutMe } from './src/AboutMe';
import { LongPage, PastePage, Round, TextPage, TextsTab, WaitPage } from './src/Texts';
import { TalkTab, type Free } from './src/FreeTalk';
import { Talk } from './src/Speak';
import { Goal } from './src/Goal';
import { Meet } from './src/Meet';
import { useReminder } from './src/notify';
import type { Step } from './src/memory';
import { Session } from './src/Session';
import { STRINGS } from './src/strings';
import { Report } from './src/Report';
import { Test } from './src/Test';
import { Today, type Go } from './src/Today';
import { Topic } from './src/Topic';
import { testDue } from './src/plan';
import { Reread, Unit } from './src/Unit';
import { weekOf } from './src/week';
import { c, font, s, ToYou } from './src/ui';
import { useApp } from './src/useApp';
import { WeakPoints } from './src/WeakPoints';
import { Welcome } from './src/Welcome';
import { Words } from './src/Words';
import { BigCard, YearTab } from './src/YearTab';
import { You } from './src/You';

type Page = 'you' | 'about' | 'weak' | 'thisWeek' | 'goal' | Go | number; // a number is a card
/** Pages to look at keep the bar at the bottom. While something is being done it is gone. */
const looking = (p: Page) => typeof p === 'number' || ['you', 'about', 'weak', 'thisWeek', 'report', 'goal'].includes(p);
const TABS = ['today', 'talk', 'texts', 'words', 'year'] as const;

export default function App() {
  // On an error the phone's own font takes over.
  const [ready, failed] = useFonts({
    [font.serif]: require('./assets/fonts/LibreCaslonCondensed-Medium.ttf'),
    [font.text]: require('./assets/fonts/Figtree-Regular.ttf'),
    [font.strong]: require('./assets/fonts/Figtree-SemiBold.ttf'),
  });
  const app = useApp();
  const t = STRINGS[app.settings.lang];
  useReminder(app, t);
  const [tab, setTab] = useState<(typeof TABS)[number]>('today');
  const [session, setSession] = useState<{ steps: Step[]; free: boolean } | null>(null);
  // The pages opened on top of a tab, so that back always leads to where one came from.
  const [pages, setPages] = useState<Page[]>([]);
  const page = pages.at(-1) ?? null;
  const go = useCallback((p: Page) => setPages((all) => [...all, p]), []);
  const [taps, setTaps] = useState(0); // tapping a tab always shows its first page
  const [focus, setFocus] = useState(false);
  const close = useCallback(() => setSession(null), []);
  const leave = useCallback(() => setPages((all) => all.slice(0, -1)), []);
  const begin = (steps: Step[], free: boolean) => setSession({ steps, free });
  const [again, setAgain] = useState(false);
  const [free, setFree] = useState<Free | null>(null); // an open talk
  const [text, setText] = useState<{ id: string; hear?: boolean } | null>(null); // the text that is open, or a page about texts
  const open = (to: Go) => {
    if (to === 'report') app.putSettings({ reportSeen: weekOf(new Date()) - 1 });
    // Fixed when the test opens, because finishing it changes the answer.
    if (to === 'test') setAgain(testDue(app.log, new Date()) === 'again');
    go(to);
  };
  const draft = useRef(''); // a pasted text that is not saved yet
  const greet = !app.settings.start || app.settings.welcome !== undefined;
  const noText = () => setText(null);
  // The page that waits turns into the text once it is there.
  const shown = text?.id === 'wait' && app.job?.state === 'ready' ? app.job.id : text?.id;
  const you = useMemo(() => ({ label: t.youOpen, go: () => go('you') }), [t, go]);
  // On a tab the phone's own back leads to Heute first, and only from there out of the app.
  // The person's own page belongs to no tab, wherever it was opened.
  const at = pages.includes('you') ? null : tab;
  const away = !greet && !session && !free && !text && !page && tab !== 'today';
  useEffect(() => {
    if (!away) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setTab('today'); return true; });
    return () => sub.remove();
  }, [away]);
  if (!ready && !failed) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style="dark" />
        <ToYou value={you}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={{ flex: 1, paddingHorizontal: 14 }}>
            {greet ? <Welcome key={app.settings.welcome} app={app} t={t} />
              : session ? <Session app={app} t={t} steps={session.steps} free={session.free} close={close} />
              : free ? <Talk app={app} t={t} task="free" opening="" start={free.start || undefined} ending={free.ending} done={() => setFree(null)} close={() => setFree(null)} />
              : shown === 'all' ? <Round app={app} t={t} close={noText} />
              : shown === 'long' ? <LongPage app={app} t={t} close={noText} wait={() => setText({ id: 'wait' })} />
              : shown === 'paste' ? <PastePage app={app} t={t} draft={draft.current} keep={(x) => { draft.current = x; }} close={noText} open={(id) => setText({ id })} wait={() => setText({ id: 'wait' })} />
              : shown === 'wait' ? <WaitPage app={app} t={t} close={noText} open={(id) => setText({ id })} />
              : shown ? <TextPage key={shown} app={app} t={t} id={shown} hear={text?.hear} close={noText} talk={(start) => { setText({ id: shown }); setFree({ start }); }} />
              : page === 'you' ? <You app={app} t={t} close={leave} go={go} />
              : page === 'about' ? <AboutMe app={app} t={t} close={leave} meet={() => go('meet')} />
              : page === 'weak' ? <WeakPoints app={app} t={t} close={leave} talk={(start) => setFree({ start })} />
              : page === 'goal' ? <Goal app={app} t={t} close={leave} />
              : page === 'meet' ? <Meet app={app} t={t} close={leave} />
              : page === 'topic' ? <Topic app={app} t={t} close={leave} />
              : page === 'unit' ? <Unit app={app} t={t} close={leave} />
              : page === 'reread' ? <Reread app={app} t={t} close={leave} />
              : page === 'test' ? <Test app={app} t={t} again={again} close={leave} />
              : page === 'report' ? <Report app={app} t={t} week={weekOf(new Date()) - 1} close={leave} />
              : page === 'thisWeek' ? <Report app={app} t={t} week={weekOf(new Date())} close={leave} />
              : page ? <BigCard n={page} t={t} close={leave} />
              : tab === 'today' ? <Today app={app} t={t} begin={begin} go={open} toTexts={() => setTab('texts')} toWords={() => { setFocus(true); setTab('words'); }} />
              : tab === 'talk' ? <TalkTab app={app} t={t} begin={setFree} toKey={you.go} toWeak={() => go('weak')} />
              : tab === 'texts' ? <TextsTab app={app} t={t} open={(id, hear) => setText({ id, hear })} go={(id) => setText({ id })} />
              : tab === 'words' ? <Words key={taps} app={app} t={t} begin={begin} focus={focus} toKey={you.go} />
              : <YearTab app={app} t={t} open={go} goal={() => go('goal')} report={() => go('thisWeek')} />}
          </View>
          {session || free || text || greet || (page && !looking(page)) ? null : (
            <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
              {TABS.map((x) => (
                <Pressable key={x} accessibilityRole="tab" accessibilityLabel={t[x]} accessibilityState={{ selected: at === x }} onPress={() => { setFocus(false); setPages([]); setTaps(taps + 1); setTab(x); }} style={{ flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ borderBottomWidth: 3, borderBottomColor: at === x ? c.ink : 'transparent', paddingBottom: 2 }}>
                    <Text maxFontSizeMultiplier={1.15} style={[s.p, { fontSize: 16 }, at === x ? { fontFamily: font.strong } : { color: c.soft }]}>{t[x]}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </KeyboardAvoidingView>
        </ToYou>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
