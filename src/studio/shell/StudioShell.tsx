import React, { createContext, lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import '@fontsource-variable/geist';
import '../ui/studio.css';
import type { CTRUsageAccess } from '../../types/ctr';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { useStudioBalance } from '../../hooks/useStudioBalance';
import { StudioGenerationNotices } from '../../components/pages/CTREngine/components/studio/StudioGenerationNotices';
import StudioWelcomeCard from '../../components/pages/CTREngine/components/StudioWelcomeCard';
import { shell } from '../copy/shell';
import { cn, isDialogOpen, Toaster, TooltipProvider } from '../ui';
import { useKeyboardCare } from '../ui/focusKeeper';
import { usePageTitle } from '../usePageTitle';
import { useViewport } from '../useViewport';
import { HelpSheet } from './HelpSheet';
import { isTyping } from './keys';
import { isWorkspacePath } from './nav';
import { PhoneTabBar, PhoneTopBar } from './PhoneBars';
import { Sidebar } from './Sidebar';

const CommandBar = lazy(() => import('./CommandBar'));
const COLLAPSED_KEY = 'studio:menu-collapsed';

const InsideShell = createContext(false);
/** A page already stands in the frame: it must not draw another one. */
export const useInsideShell = () => useContext(InsideShell);

const readCollapsed = () => { try { return localStorage.getItem(COLLAPSED_KEY) === '1'; } catch { return false; } };

export interface StudioShellProps {
  usageAccess?: CTRUsageAccess | null;
  isLoadingQuota?: boolean;
  children: React.ReactNode;
}

/** The frame around every Studio page: menu, search, help, notices. */
export function StudioShell({ usageAccess, isLoadingQuota, children }: StudioShellProps) {
  const { pathname } = useLocation();
  const viewport = useViewport();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [helping, setHelping] = useState(false);
  const main = useRef<HTMLElement>(null);
  const workspace = isWorkspacePath(pathname);
  const phone = viewport === 'phone';
  const rail = viewport === 'compact' || (viewport === 'wide' && collapsed);
  usePageTitle(shell.titles[pathname.replace(/\/$/, '')] ?? (pathname.startsWith('/ai-thumbnails/settings') ? shell.nav.settings : undefined));
  usePlaceInPage(main);
  useKeyboardCare();

  const openSearch = () => { setSearched(true); setSearching(true); };
  const toggle = () => setCollapsed((was) => {
    try { localStorage.setItem(COLLAPSED_KEY, was ? '0' : '1'); } catch { /* The choice lasts until the page is reloaded. */ }
    return !was;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const command = (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
      if (command && key === 'k') {
        event.preventDefault();
        // Never over a window that waits for an answer.
        if (isDialogOpen()) return;
        setSearched(true);
        setSearching((was) => !was);
      }
      else if (command && key === 'b' && viewport === 'wide' && !isTyping(event)) { event.preventDefault(); toggle(); }
      else if (event.key === '?' && !command && !isTyping(event) && !isDialogOpen()) { event.preventDefault(); setHelping(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewport]);

  return (
    <InsideShell.Provider value={true}>
      <TooltipProvider>
        <div className="studio min-h-dvh bg-st-shell" style={{ '--st-menu': rail ? 'var(--st-rail)' : 'var(--st-sidebar)' } as React.CSSProperties}>
          <a href="#studio-main" className="sr-only z-st-toast rounded-lg bg-st-fg px-4 py-2 text-ui font-medium text-st-shell focus:not-sr-only focus:fixed focus:left-3 focus:top-3">{shell.skipToContent}</a>
          {phone
            ? !workspace && <PhoneTopBar usageAccess={usageAccess} onSearch={openSearch} onHelp={() => setHelping(true)} />
            : <Sidebar usageAccess={usageAccess} isLoadingQuota={isLoadingQuota} isCollapsed={rail} onToggle={viewport === 'wide' ? toggle : undefined} onSearch={openSearch} onHelp={() => setHelping(true)} />}
          <main
            ref={main}
            id="studio-main"
            tabIndex={-1}
            className={cn(
              'outline-none',
              phone
                ? cn('bg-st-surface', workspace ? 'min-h-dvh' : 'min-h-[calc(100dvh-var(--st-topbar))] pb-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]')
                : 'fixed inset-y-2 left-[var(--st-menu)] right-2 overflow-y-auto rounded-xl bg-st-surface',
            )}
          >
            {workspace ? children : (
              <div className="px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-10">
                {/* A new account from AI Thumbnails: its welcome, in place of base.tube's onboarding. */}
                <StudioWelcomeCard className="mx-auto max-w-[47.5rem]" />
                {children}
              </div>
            )}
          </main>
          {phone && !workspace && <PhoneTabBar />}
          <StudioGenerationNotices />
          <HelpSheet open={helping} onOpenChange={setHelping} />
          {searched && <Suspense fallback={null}><CommandBar open={searching} onOpenChange={setSearching} /></Suspense>}
        </div>
        <Toaster />
      </TooltipProvider>
    </InsideShell.Provider>
  );
}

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

/** The route that holds the frame: pages change inside it, the menu stays. */
export default function StudioFrame() {
  const { account, resolved } = useStudioAccountState();
  const { usageAccess, isLoadingQuota } = useStudioBalance(account, resolved);
  return (
    <StudioShell usageAccess={usageAccess} isLoadingQuota={isLoadingQuota || !resolved}>
      <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
    </StudioShell>
  );
}

/** A page's code is on its way. Nothing is drawn: the page has its own placeholder, and two in a row flicker. */
export const PageLoading = () => <span role="status" className="sr-only">{shell.loadingPage}</span>;
