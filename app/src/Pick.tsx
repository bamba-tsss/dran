import { useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { Page, useBack } from './parts';
import { placeOf, sentences, type Text as Story } from './plan';
import { usePlace } from './place';
import type { T } from './strings';
import type { AppState } from './useApp';
import { Btn, Title, Top, c, font, s } from './ui';
import { Tappable } from './Tappable';

type Marked = { key: string; text: string; from: string };

/** A text already read: tap the words worth keeping, then add them all to the cards at once. */
export function Pick({ app, t, story, done, back, close = done }: { close?: () => void; app: AppState; t: T; story: Story; done: () => void; back?: boolean }) {
  const { width } = useWindowDimensions();
  const { before, now } = usePlace<{ marked: Marked[]; y: number }>(app, placeOf('pick', story.title));
  const [marked, setMarked] = useState<Marked[]>(before?.marked ?? []);
  const y = useRef(before?.y ?? 0);
  const over = useRef(false);
  now.current = () => (over.current || !(marked.length || y.current) ? null : { marked, y: y.current });
  useBack(close);
  const toggle = (key: string, text: string, from: string) => setMarked((m) => (m.some((x) => x.key === key) ? m.filter((x) => x.key !== key) : [...m, { key, text, from }]));
  return (
    <>
      <Top left={back ? t.back : ''} onLeft={back ? done : undefined} right={marked.length ? t.marked(marked.length) : undefined} />
      <Page y={y} color={c.mint} foot={<Btn kind="main" big label={marked.length ? t.keepMarked(marked.length) : back ? t.back : t.noneNew} onPress={() => { over.current = true; app.addMarked(marked, story.title); done(); }} />}>
        <Title max={38} width={width - 64}>{t.pickTitle}</Title>
        <Text style={[s.p, s.mid]}>{t.pickText}</Text>
        {story.lines.map((l, i) => (
          <View key={i} style={{ gap: 2 }}>
            {l.who ? <Text style={[s.p, { fontFamily: font.strong }]}>{l.who}</Text> : null}
            <Text style={{ fontFamily: font.text, fontSize: 20, lineHeight: 32, color: c.ink }}>
              {sentences(l.text).map((x, n) => <Tappable key={n} of={x} id={`${i}.${n}`} active={marked.map((m) => m.key)} tap={toggle} />)}
            </Text>
          </View>
        ))}
      </Page>
    </>
  );
}
