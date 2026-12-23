import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import '@fontsource-variable/geist';
import '../ui/studio.css';
import { shell } from '../copy/shell';
import { cn, Toaster, TooltipProvider } from '../ui';
import { useKeyboardCare } from '../ui/focusKeeper';
import { useViewport } from '../useViewport';
import { isTyping } from './keys';

const COLLAPSED_KEY = 'studio:menu-collapsed';
const readCollapsed = () => { try { return localStorage.getItem(COLLAPSED_KEY) === '1'; } catch { return false; } };

export interface AppFrameProps {
  /** The menu beside the page. `rail`: icons only. `onToggle` is missing when the window decides. */
  menu: (state: { rail: boolean; onToggle?: () => void }) => React.ReactNode;
  /** Phone: above the page, and under it. */
  topBar: React.ReactNode;
  tabBar: React.ReactNode;
  /** The page takes the whole window: its own bars replace the phone's. */
  bare?: boolean;
  /** What floats over the page: notices, help, search. */
  over?: React.ReactNode;
  children: React.ReactNode;
}

const PHONE_TOP = 'calc(var(--st-topbar) + env(safe-area-inset-top))';
const PHONE_BARS = 'calc(var(--st-tabbar) + env(safe-area-inset-bottom))';

/** The frame the Studio and the Creator Hub share: a menu on the window's own grey, the page on its surface. */
export function AppFrame({ menu, topBar, tabBar, bare = false, over, children }: AppFrameProps) {
  const viewport = useViewport();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const main = useRef<HTMLElement>(null);
  const phone = viewport === 'phone';
  const wide = viewport === 'wide';
  const rail = viewport === 'compact' || (wide && collapsed);
  const bars = phone && !bare;
  usePlaceInPage(main);
  useKeyboardCare();

  const toggle = () => setCollapsed((was) => {
    try { localStorage.setItem(COLLAPSED_KEY, was ? '0' : '1'); } catch { /* The choice lasts until the page is reloaded. */ }
    return !was;
  });
  useEffect(() => {
    if (!wide) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'b' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey || isTyping(event)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wide]);

  // What floats at the bottom of the window from outside the frame (the upload queue) stays above the phone's tabs.
  useEffect(() => {
    if (!bars) return;
    document.documentElement.style.setProperty('--st-bottom-bar', PHONE_BARS);
    return () => { document.documentElement.style.removeProperty('--st-bottom-bar'); };
  }, [bars]);

  const measures = {
    '--st-menu': rail ? 'var(--st-rail)' : 'var(--st-sidebar)',
    // The page's surface inside the window: for what is as tall as the page, or fixed to its edges.
    '--st-page-top': !phone ? '0.5rem' : bare ? '0px' : PHONE_TOP,
    '--st-page-side': phone ? '0px' : '0.5rem',
    '--st-page-bottom': !phone ? '0.5rem' : bare ? '0px' : PHONE_BARS,
    '--st-page-height': 'calc(100dvh - var(--st-page-top) - var(--st-page-bottom))',
    // Where a bar that stays in view stops: under the phone's bar, or at the top of the page.
    '--st-page-sticky': bars ? PHONE_TOP : '0px',
  } as React.CSSProperties;

  return (
    <TooltipProvider>
      <div className="studio min-h-dvh bg-st-shell" style={measures}>
        <a href="#studio-main" className="sr-only z-st-toast rounded-lg bg-st-fg px-4 py-2 text-ui font-medium text-st-shell focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{shell.skipToContent}</a>
        {phone ? bars && topBar : menu({ rail, onToggle: wide ? toggle : undefined })}
        <main
          ref={main}
          id="studio-main"
          tabIndex={-1}
          className={cn(
            'outline-none',
            phone
              ? cn('bg-st-surface', bare ? 'min-h-dvh' : 'min-h-[calc(100dvh-var(--st-topbar))] pb-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]')
              // Above the menu: a window opened by the page covers both.
              : 'fixed inset-y-2 left-[var(--st-menu)] right-2 z-st-bar overflow-y-auto rounded-xl bg-st-surface',
          )}
        >
          {children}
        </main>
        {bars && tabBar}
        {over}
      </div>
      <Toaster />
    </TooltipProvider>
  );
}

/** The margins around a page. A workspace that fills its surface does without. */
export const PageArea = ({ children }: { children: React.ReactNode }) => <div className="px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-10">{children}</div>;

/** A new page starts at its top and takes the focus; Back returns to where the page was left. */
function usePlaceInPage(main: React.RefObject<HTMLElement>) {
  const { pathname, key } = useLocation();
  const type = useNavigationType();
  const places = useRef(new Map<string, number>());
  const previous = useRef(pathname);
  useEffect(() => {
    const node = main.current;
    if (!node) return;
    const remember = () => places.current.set(key, node.scrollTop);
    node.addEventListener('scroll', remember, { passive: true });
    return () => node.removeEventListener('scroll', remember);
  }, [key, main]);
  useLayoutEffect(() => {
    const node = main.current;
    if (!node || previous.current === pathname) return;
    previous.current = pathname;
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    const place = type === 'POP' ? places.current.get(key) ?? 0 : 0;
    node.scrollTop = place;
    if (!place) return;
    // Its content may still be loading: try again until the place exists.
    let frames = 40;
    let request = requestAnimationFrame(function retry() {
      if (Math.abs(node.scrollTop - place) < 2 || !frames--) return;
      node.scrollTop = place;
      request = requestAnimationFrame(retry);
    });
    return () => cancelAnimationFrame(request);
  }, [pathname, key, type, main]);
}
