import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu as MenuIcon } from 'lucide-react';
import { profile } from '../copy/profile';
import { AccountMenu } from '../shell/AccountMenu';
import { Brand, MenuEntry, MenuFrame, TabBar, TabButton, TabEntry, TopBar } from '../shell/MenuParts';
import type { NavItem } from '../shell/nav';
import { cn, Sheet } from '../ui';
import { activeProfilePath, PROFILE_TABS, profileNav, SITE_NAV } from './nav';
import { useSignedInByEmail } from './useAccount';

const BRAND = { to: '/', label: profile.home, area: '' };

/** The menu: the account's pages, the way back to the site, the account. */
export function ProfileMenu({ rail, onToggle }: { rail: boolean; onToggle?: () => void }) {
  return (
    <MenuFrame brand={BRAND} rail={rail} onToggle={onToggle}>
      <ProfileNav rail={rail} className={cn('-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2', rail ? 'flex flex-col items-center' : 'self-stretch')} />
      <div className={cn('flex shrink-0 flex-col pb-2.5 pt-2', rail ? 'items-center' : 'w-full')}>
        <AccountMenu area="profile" shape={rail ? 'icon' : 'row'} side={rail ? 'right' : 'top'} />
      </div>
    </MenuFrame>
  );
}

function ProfileNav({ rail = false, className }: { rail?: boolean; className?: string }) {
  const active = activeProfilePath(useLocation().pathname);
  const byEmail = useSignedInByEmail();
  const entry = ({ path, label, icon }: NavItem) => <MenuEntry key={path} to={path} label={label} icon={icon} active={path === active} rail={rail} />;
  return (
    <nav aria-label={profile.navigation} className={className}>
      <div className="space-y-0.5">{profileNav(byEmail).map(entry)}</div>
      <div role="group" aria-label={profile.site} className="mt-5 space-y-0.5">
        {!rail && <p aria-hidden="true" className="px-2.5 pb-1.5 text-ui-xs font-medium text-st-fg-3">{profile.site}</p>}
        {SITE_NAV.map(entry)}
      </div>
    </nav>
  );
}

/** Phone, top: the way home and the account. */
export const ProfileTopBar = () => (
  <TopBar>
    <Brand {...BRAND} className="mr-auto" />
    <AccountMenu area="profile" shape="icon" side="bottom" />
  </TopBar>
);

/** Phone, bottom: three pages, and all the others behind the last button. */
export function ProfileTabBar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const active = activeProfilePath(pathname);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <TabBar label={profile.navigation}>
        {PROFILE_TABS.map(({ path, label, icon }) => <TabEntry key={path} to={path} label={label} icon={icon} active={path === active} />)}
        <TabButton label={profile.menu} icon={MenuIcon} active={open || !PROFILE_TABS.some(({ path }) => path === active)} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} />
      </TabBar>
      <Sheet open={open} onOpenChange={setOpen} title={profile.navigation} className="h-auto max-h-[92dvh]" bodyClassName="px-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <ProfileNav />
      </Sheet>
    </>
  );
}
