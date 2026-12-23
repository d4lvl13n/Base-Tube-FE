import { useCallback, useState } from 'react';
import type { HubVideo } from './types';

/**
 * The videos ticked for a change to several. Only a video on screen can be ticked: one that left
 * the list no longer counts, and other filters, or another order, start with none.
 */
export function useSelection(videos: readonly HubVideo[], scope: string) {
  const [ticked, setTicked] = useState<{ scope: string; ids: ReadonlySet<number> }>({ scope, ids: new Set() });
  const ids = ticked.scope === scope ? ticked.ids : NONE;
  const set = useCallback((next: Iterable<number>) => setTicked({ scope, ids: new Set(Array.from(next)) }), [scope]);
  const toggle = useCallback((id: number, on: boolean) => setTicked((before) => {
    const next = new Set(before.scope === scope ? Array.from(before.ids) : []);
    if (on) next.add(id);
    else next.delete(id);
    return { scope, ids: next };
  }), [scope]);
  return { selected: videos.filter(({ id }) => ids.has(id)), toggle, set };
}

const NONE: ReadonlySet<number> = new Set();
