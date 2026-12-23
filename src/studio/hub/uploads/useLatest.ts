import { useMemo, useRef } from 'react';

/**
 * The value of the last render, for work that outlives a render. The workspace answers some
 * actions only in its state: `after` reads it once React has drawn the answer.
 */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return useMemo(() => ({
    after: async <R,>(read: (now: T) => R): Promise<R> => {
      await new Promise((resolve) => { setTimeout(resolve, 0); });
      return read(ref.current);
    },
  }), []);
}
