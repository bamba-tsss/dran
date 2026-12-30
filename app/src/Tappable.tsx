import { Text } from 'react-native';
import { tokens } from './plan';
import { c } from './ui';

/** A sentence in which every word can be tapped. */
export function Tappable({ of, id, active, tap }: { of: string; id: string; active: string[]; tap: (key: string, word: string, sentence: string) => void }) {
  let at = 0;
  const out = tokens(of).map((w, i) => {
    const start = of.indexOf(w, at);
    const before = of.slice(at, start);
    at = start + w.length;
    const key = `${id}.${i}`;
    const on = active.includes(key);
    return <Text key={key}>{before}<Text accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => tap(key, w, of)} style={on ? { backgroundColor: c.ink, color: c.card } : null}>{w}</Text></Text>;
  });
  return <>{out}{of.slice(at)} </>;
}
