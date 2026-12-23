import { useEffect, useRef } from 'react';

/** Says to the page that closing would lose something, and lets the browser ask before the tab is closed. */
export function useUnsaved(dirty: boolean, unsaved: React.MutableRefObject<boolean>) {
  useEffect(() => {
    unsaved.current = dirty;
    if (!dirty) return undefined;
    const ask = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', ask);
    return () => { unsaved.current = false; window.removeEventListener('beforeunload', ask); };
  }, [dirty, unsaved]);
}

/** Cmd+S and Ctrl+S save: nobody means to save the page of the browser with a form open. */
export function useSaveKeys(on: boolean, save: () => void) {
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    if (!on) return undefined;
    const press = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [on]);
}
