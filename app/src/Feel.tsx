import { useWindowDimensions } from 'react-native';
import type { Feel as Felt } from './level';
import { Page, useBack } from './parts';
import type { T } from './strings';
import { Art, Btn, Title, Top, c } from './ui';

/** One tap after each exercise. It decides, more than anything else, how hard the next one gets. */
export function Feel({ t, done }: { t: T; done: (f: Felt | null) => void }) {
  const { width } = useWindowDimensions();
  useBack(() => done(null));
  return (
    <>
      <Top left="" />
      <Page color={c.sky} foot={(['easy', 'right', 'hard'] as const).map((f) => <Btn key={f} big label={t[f === 'easy' ? 'feelEasy' : f === 'right' ? 'feelRight' : 'feelHard']} color={c.empty} onPress={() => done(f)} />)}>
        <Art scene="think" />
        <Title max={48} width={width - 64}>{t.feelTitle}</Title>
      </Page>
    </>
  );
}
