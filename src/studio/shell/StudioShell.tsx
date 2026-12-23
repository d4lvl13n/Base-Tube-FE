import React, { createContext, lazy, Suspense, useContext, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import type { CTRUsageAccess } from '../../types/ctr';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { useStudioBalance } from '../../hooks/useStudioBalance';
import { StudioGenerationNotices } from '../../components/pages/CTREngine/components/studio/StudioGenerationNotices';
import StudioWelcomeCard from '../../components/pages/CTREngine/components/StudioWelcomeCard';
import { shell } from '../copy/shell';
import { isDialogOpen } from '../ui';
import { usePageTitle } from '../usePageTitle';
import { AppFrame, PageArea } from './AppFrame';
import PageLoading from './PageLoading';
import { HelpSheet } from './HelpSheet';
import { isTyping } from './keys';
import { isWorkspacePath } from './nav';
import { PhoneTabBar, PhoneTopBar } from './PhoneBars';
import { Sidebar } from './Sidebar';

const CommandBar = lazy(() => import('./CommandBar'));

const InsideShell = createContext(false);
/** A page already stands in the frame: it must not draw another one. */
export const useInsideShell = () => useContext(InsideShell);

export interface StudioShellProps {
  usageAccess?: CTRUsageAccess | null;
  isLoadingQuota?: boolean;
  children: React.ReactNode;
}

/** The frame around every Studio page: menu, search, help, notices. */
export function StudioShell({ usageAccess, isLoadingQuota, children }: StudioShellProps) {
  const { pathname } = useLocation();
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [helping, setHelping] = useState(false);
  const workspace = isWorkspacePath(pathname);
  usePageTitle(shell.titles[pathname.replace(/\/$/, '')] ?? (pathname.startsWith('/ai-thumbnails/settings') ? shell.nav.settings : undefined));

  const openSearch = () => { setSearched(true); setSearching(true); };
  const openHelp = () => setHelping(true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const command = (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
      if (command && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        // Never over a window that waits for an answer.
        if (isDialogOpen()) return;
        setSearched(true);
        setSearching((was) => !was);
      }
      else if (event.key === '?' && !command && !isTyping(event) && !isDialogOpen()) { event.preventDefault(); openHelp(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <InsideShell.Provider value={true}>
      <AppFrame
        bare={workspace}
        menu={({ rail, onToggle }) => <Sidebar usageAccess={usageAccess} isLoadingQuota={isLoadingQuota} isCollapsed={rail} onToggle={onToggle} onSearch={openSearch} onHelp={openHelp} />}
        topBar={<PhoneTopBar usageAccess={usageAccess} onSearch={openSearch} onHelp={openHelp} />}
        tabBar={<PhoneTabBar />}
        over={(
          <>
            <StudioGenerationNotices />
            <HelpSheet open={helping} onOpenChange={setHelping} />
            {searched && <Suspense fallback={null}><CommandBar open={searching} onOpenChange={setSearching} /></Suspense>}
          </>
        )}
      >
        {workspace ? children : (
          <PageArea>
            {/* A new account from AI Thumbnails: its welcome, in place of base.tube's onboarding. */}
            <StudioWelcomeCard className="mx-auto max-w-[47.5rem] group-data-[whole]/frame:hidden" />
            {children}
          </PageArea>
        )}
      </AppFrame>
    </InsideShell.Provider>
  );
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
