import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu as MenuIcon } from 'lucide-react';
import { site } from '../copy/site';
import { AccountMenu } from '../shell/AccountMenu';
import { Brand, MenuEntry, TabBar, TabButton, TabEntry, TopBar } from '../shell/MenuParts';
import type { NavItem } from '../shell/nav';
import { Sheet } from '../ui';
import { activeSitePath, CREATE_NAV, HOME, SITE_NAV, SITE_TABS } from './nav';
import { SearchButton } from './search/SiteSearch';

/** Phone, top: the way home, the search, the account. */
export const SiteTopBar = () => (
  <TopBar>
    <Brand to={HOME} label={site.brandHome} area="" className="mr-auto" />
    <SearchButton />
    <AccountMenu area="site" shape="icon" side="bottom" />
  </TopBar>
);

/** Phone, bottom: three pages, and all the others behind the last button. */
export function SiteTabBar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const active = activeSitePath(pathname);
  useEffect(() => setOpen(false), [pathname]);
  const entry = ({ path, label, icon }: NavItem) => <MenuEntry key={path} to={path} label={label} icon={icon} active={path === active} />;
  return (
    <>
      <TabBar label={site.navigation}>
        {SITE_TABS.map(({ path, label, icon }) => <TabEntry key={path} to={path} label={label} icon={icon} active={path === active} />)}
        <TabButton label={site.menu} icon={MenuIcon} active={open || (active !== null && !SITE_TABS.some(({ path }) => path === active))} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} />
      </TabBar>
      <Sheet open={open} onOpenChange={setOpen} title={site.navigation} className="h-auto max-h-[92dvh]" bodyClassName="px-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <nav aria-label={site.navigation}>
          <div className="space-y-0.5">{SITE_NAV.map(entry)}</div>
          <div role="group" aria-label={site.create} className="mt-5 space-y-0.5">
            <p aria-hidden="true" className="px-2.5 pb-1.5 text-ui-xs font-medium text-st-fg-3">{site.create}</p>
            {CREATE_NAV.map(entry)}
          </div>
        </nav>
      </Sheet>
    </>
  );
}
