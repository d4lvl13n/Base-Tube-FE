import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { site } from '../copy/site';
import { AppFrame } from '../shell/AppFrame';
import PageLoading from '../shell/PageLoading';
import { cn } from '../ui';
import { usePageTitle } from '../usePageTitle';
import { Dock } from './Dock';
import { isStagePath, isWatchPath, siteTitle } from './nav';
import { SiteTabBar, SiteTopBar } from './PhoneBars';

/** The route that holds the public pages: they change inside it, the floating menu stays. */
export default function SiteFrame() {
  const { pathname } = useLocation();
  usePageTitle(siteTitle(pathname), site.product);
  return (
    <AppFrame
      stage
      // A video hides the menu while it plays: its page draws its own.
      menu={() => !isWatchPath(pathname) && <Dock className="fixed left-1/2 top-4 z-st-nav -translate-x-1/2" />}
      topBar={<SiteTopBar />}
      tabBar={<SiteTabBar />}
    >
      {/* Where a page does not open on a picture, it starts under the menu. */}
      <div className={cn(!isStagePath(pathname) && 'md:pt-14')}><Suspense fallback={<PageLoading />}><Outlet /></Suspense></div>
    </AppFrame>
  );
}
