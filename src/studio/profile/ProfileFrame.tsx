import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { profile } from '../copy/profile';
import { AppFrame } from '../shell/AppFrame';
import PageLoading from '../shell/PageLoading';
import { usePageTitle } from '../usePageTitle';
import { ProfileMenu, ProfileTabBar, ProfileTopBar } from './ProfileMenu';
import { profileTitle } from './nav';

/** The route that holds a person's own pages: they change inside it, the menu stays. */
export default function ProfileFrame() {
  usePageTitle(profileTitle(useLocation().pathname), profile.product);
  return (
    <AppFrame menu={(state) => <ProfileMenu {...state} />} topBar={<ProfileTopBar />} tabBar={<ProfileTabBar />}>
      <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
    </AppFrame>
  );
}
