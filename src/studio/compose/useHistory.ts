import { useCallback, useEffect, useReducer } from 'react';

const LIMIT = 100;
/** Changes of one control closer than this are one step back. */
const PAUSE = 800;

export interface History<T> { past: T[]; now: T; future: T[]; tag?: string; at: number }
export type HistoryAction<T> =
  | { type: 'set'; next: (now: T) => T; tag?: string; at: number }
  | { type: 'amend'; change: (value: T) => T }
  | { type: 'reset'; value: T }
  | { type: 'undo' }
  | { type: 'redo' };

export function historyReducer<T>(state: History<T>, action: HistoryAction<T>): History<T> {
  if (action.type === 'reset') return { past: [], now: action.value, future: [], at: 0 };
  if (action.type === 'amend') return { ...state, past: state.past.map(action.change), now: action.change(state.now), future: state.future.map(action.change) };
  if (action.type === 'undo') {
    if (!state.past.length) return state;
    return { past: state.past.slice(0, -1), now: state.past[state.past.length - 1], future: [state.now, ...state.future], at: 0 };
  }
  if (action.type === 'redo') {
    if (!state.future.length) return state;
    return { past: [...state.past, state.now], now: state.future[0], future: state.future.slice(1), at: 0 };
  }
  const now = action.next(state.now);
  if (now === state.now) return state;
  // One drag is one step however long it takes; one slider or one text, until a pause.
  const same = Boolean(action.tag) && action.tag === state.tag && (action.tag!.startsWith('drag') || action.at - state.at < PAUSE);
  return { past: same ? state.past : [...state.past, state.now].slice(-LIMIT), now, future: [], tag: action.tag, at: action.at };
}

/** A value with undo and redo. `tag` groups the small changes of one gesture. */
export function useHistory<T>(initial: () => T) {
  const [state, dispatch] = useReducer(historyReducer<T>, undefined, () => ({ past: [], now: initial(), future: [], at: 0 }) as History<T>);
  const set = useCallback((next: (now: T) => T, tag?: string) => dispatch({ type: 'set', next, tag, at: Date.now() }), []);
  /** Changes every step at once, and adds none. */
  const amend = useCallback((change: (value: T) => T) => dispatch({ type: 'amend', change }), []);
  const reset = useCallback((value: T) => dispatch({ type: 'reset', value }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  return { value: state.now, set, amend, reset, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.tagName === 'TEXTAREA' || (target.tagName === 'INPUT' && !['range', 'color', 'checkbox', 'radio', 'button'].includes((target as HTMLInputElement).type)));

/** ⌘Z and ⇧⌘Z, except in a text field, which has its own. */
export function useUndoKeys({ undo, redo, enabled }: { undo: () => void; redo: () => void; enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || typing(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === 'z') { event.preventDefault(); (event.shiftKey ? redo : undo)(); }
      else if (key === 'y' && event.ctrlKey) { event.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, enabled]);
}
