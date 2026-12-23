import { useEffect, useRef, useState } from 'react';
import { isTyping } from '../shell/keys';
import type { Workspace } from './useWorkspace';

/** Controls that use the arrow keys themselves. */
const OWNS_ARROWS = '[role="tablist"], [role="radiogroup"], input[type="range"], [role="slider"]';

/**
 * One key each, never while writing: arrows change version, B shows the one before while held,
 * C compares, Y shows YouTube, Escape goes back a step.
 */
export function useShortcuts(workspace: Workspace) {
  const [holding, setHolding] = useState(false);
  const latest = useRef(workspace);
  latest.current = workspace;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (isTyping(event) || event.metaKey || event.ctrlKey || event.altKey) return;
      const { versions, ordered, current, parent, view, go, tiles, show } = latest.current;
      if (!current) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'arrowright') {
        if (view === 'all' || view === 'ideas' || view === 'compare' || (event.target as HTMLElement | null)?.closest?.(OWNS_ARROWS)) return;
        const next = ordered[ordered.indexOf(current) + (key === 'arrowright' ? 1 : -1)];
        if (next) { event.preventDefault(); show(next); }
      } else if (key === 'b') { if (parent) setHolding(true); }
      else if (key === 'c') { if (versions.length > 1) go({ view: view === 'compare' ? null : 'compare', version: current.id }); }
      else if (key === 'y') go({ view: view === 'youtube' ? null : 'youtube', version: current.id });
      else if (key === 'escape') {
        if (view === 'compare' || view === 'youtube') go({ view: null, version: current.id });
        else if ((view === 'one' || view === 'ideas') && tiles.length > 1) go({ view: 'all', version: null });
      }
    };
    const release = (event: KeyboardEvent) => { if (event.key.toLowerCase() === 'b') setHolding(false); };
    const stop = () => setHolding(false);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', stop);
    };
  }, []);
  return { holding, setHolding };
}
