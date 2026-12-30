// Where you were in a text, a story or a draft. Going back, a call or a closed app must not lose it.
import { useEffect, useRef, useState } from 'react';
import { AppState as Phone } from 'react-native';
import type { AppState } from './useApp';

/** What was kept under this name, and a place to say what to keep now. `null` forgets it. */
export function usePlace<S>(app: AppState, id: string) {
  const [before] = useState(() => app.settings.places?.[id] as S | undefined);
  const now = useRef<() => S | null>(() => null);
  useEffect(() => {
    const save = () => app.keepPlace(id, now.current());
    const sub = Phone.addEventListener('change', (state) => { if (state !== 'active') save(); });
    return () => { sub.remove(); save(); };
  }, [id]);
  return { before, now };
}
