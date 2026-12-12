import { RefObject, useLayoutEffect, useState } from 'react';
import { observeLayoutChanges } from '../utils/observeLayoutChanges';

// The bar can wrap differently with zoom, long translations and low-credit notices.
export function useStudioBarBounds(flow: RefObject<HTMLDivElement | null>) {
  const [bounds, setBounds] = useState<{ left: number; width: number }>();
  useLayoutEffect(() => {
    const element = flow.current;
    const bar = element?.querySelector<HTMLElement>('.thumbnail-generate-bar');
    if (!element || !bar) return;
    const shell = element.closest<HTMLElement>('.ai-studio-shell') || element;
    const measure = () => {
      const { left, width } = element.getBoundingClientRect();
      setBounds(current => current?.left === left && current.width === width ? current : { left, width });
      if (bar.offsetHeight) shell.style.setProperty('--studio-bar-height', bar.offsetHeight + 'px');
    };
    measure();
    const stop = observeLayoutChanges([element, shell, bar], measure);
    return () => { stop(); shell.style.removeProperty('--studio-bar-height'); };
  }, [flow]);
  return bounds;
}
