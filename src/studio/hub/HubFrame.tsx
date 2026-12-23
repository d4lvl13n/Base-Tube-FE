import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ChannelSelectionProvider } from '../../contexts/ChannelSelectionContext';
import { hub } from '../copy/hub';
import { AppFrame } from '../shell/AppFrame';
import PageLoading from '../shell/PageLoading';
import { usePageTitle } from '../usePageTitle';
import { HubMenu, HubTabBar, HubTopBar } from './HubMenu';
import { hubTitle } from './nav';

/**
 * The route that holds every Creator Hub page: pages change inside it, the menu and the chosen
 * channel stay. A page brings its own margins (`PageArea`).
 */
export default function HubFrame() {
  usePageTitle(hubTitle(useLocation().pathname), hub.product);
  return (
    <ChannelSelectionProvider>
      <AppFrame menu={(state) => <HubMenu {...state} />} topBar={<HubTopBar />} tabBar={<HubTabBar />}>
        <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
      </AppFrame>
    </ChannelSelectionProvider>
  );
}
