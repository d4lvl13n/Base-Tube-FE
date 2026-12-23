import { useCallback, useEffect, useRef, useState } from 'react';
import { thumbnailStudioApi as api } from '../../api/thumbnailStudio';
import type { Library } from '../../types/studioComposition';
import { errorText } from './model';

interface Shelf<T> { items: T[]; next: number | null; state: 'idle' | 'loading' | 'ready' | 'failed'; error: string }
const empty = <T,>(): Shelf<T> => ({ items: [], next: null, state: 'idle', error: '' });
type Kind = 'assets' | 'videos' | 'templates';
type Item<K extends Kind> = Library[K][number];

/** One paged list of the compose library: images, videos or templates. */
export function useShelf<K extends Kind>(kind: K) {
  const [shelf, setShelf] = useState<Shelf<Item<K>>>(empty);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const load = useCallback((page = 1) => {
    setShelf((was) => ({ ...was, state: 'loading', error: '' }));
    return api.designLibrary({ include: kind, page }).then(
      (result) => {
        if (!alive.current) return;
        setShelf((was) => ({ items: [...(page === 1 ? [] : was.items), ...(result[kind] as Item<K>[])], next: result.nextPage, state: 'ready', error: '' }));
      },
      (failure) => { if (alive.current) setShelf((was) => ({ ...was, state: 'failed', error: errorText(failure) })); },
    );
  }, [kind]);
  /** Lists that arrive with another read, or gain an item here. */
  const put = useCallback((change: (items: Item<K>[]) => Item<K>[], next?: number | null) => {
    setShelf((was) => ({ items: change(was.items), next: next === undefined ? was.next : next, state: 'ready', error: '' }));
  }, []);
  return { ...shelf, load, put };
}
