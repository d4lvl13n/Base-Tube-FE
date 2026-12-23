import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu as MenuIcon, Plus } from 'lucide-react';
import { hub } from '../copy/hub';
import { AccountMenu } from '../shell/AccountMenu';
import { Brand, MenuEntry, MenuFrame, TabBar, TabButton, TabEntry, TopBar } from '../shell/MenuParts';
import type { NavItem } from '../shell/nav';
import { ButtonLink, cn, Sheet, Tooltip } from '../ui';
import { ChannelSwitcher, useHasChannel } from './ChannelSwitcher';
import { activeHubPath, ADD_VIDEOS, HUB_BUSINESS, HUB_HOME, HUB_NAV, HUB_TABS } from './nav';

const BRAND = { to: HUB_HOME, label: hub.home, area: hub.brandArea };

/** The menu: the channel, the way to add videos, the pages, the account. */
export function HubMenu({ rail, onToggle }: { rail: boolean; onToggle?: () => void }) {
  const hasChannel = useHasChannel();
  const place = rail ? 'items-center' : 'w-full';
  return (
    <MenuFrame brand={BRAND} rail={rail} onToggle={onToggle}>
      <div className={cn('mb-3 flex shrink-0 flex-col gap-1.5', place)}>
        <ChannelSwitcher rail={rail} />
        {hasChannel && (rail
          ? <Tooltip label={hub.addVideos} side="right"><AddVideos iconOnly /></Tooltip>
          : <AddVideos />)}
      </div>
      <HubNav rail={rail} className={cn('-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2', rail ? 'flex flex-col items-center' : 'self-stretch')} />
      <div className={cn('flex shrink-0 flex-col pb-2.5 pt-2', place)}>
        <AccountMenu area="hub" shape={rail ? 'icon' : 'row'} side={rail ? 'right' : 'top'} />
      </div>
    </MenuFrame>
  );
}

const AddVideos = React.forwardRef<HTMLAnchorElement, { iconOnly?: boolean }>(function AddVideos({ iconOnly = false, ...rest }, ref) {
  return iconOnly
    ? <ButtonLink ref={ref} to={ADD_VIDEOS} aria-label={hub.addVideos} className="w-9 px-0 coarse:w-11" {...rest}><Plus aria-hidden="true" /></ButtonLink>
    : <ButtonLink ref={ref} to={ADD_VIDEOS} size="sm" block {...rest}><Plus aria-hidden="true" />{hub.addVideos}</ButtonLink>;
});

/** Every page, and what a creator sells in its own group. */
function HubNav({ rail = false, className }: { rail?: boolean; className?: string }) {
  const active = activeHubPath(useLocation().pathname);
  const entry = ({ path, label, icon }: NavItem) => <MenuEntry key={path} to={path} label={label} icon={icon} active={path === active} rail={rail} />;
  return (
    <nav aria-label={hub.navigation} className={className}>
      <div className="space-y-0.5">{HUB_NAV.map(entry)}</div>
      {HUB_BUSINESS.length > 0 && (
        <div role="group" aria-label={hub.business} className="mt-5 space-y-0.5">
          {!rail && <p aria-hidden="true" className="px-2.5 pb-1.5 text-ui-xs font-medium text-st-fg-3">{hub.business}</p>}
          {HUB_BUSINESS.map(entry)}
        </div>
      )}
    </nav>
  );
}

/** Phone, top: the channel, the way to add videos, the account. */
export function HubTopBar() {
  const hasChannel = useHasChannel();
  return (
    <TopBar>
      {hasChannel ? <div className="mr-auto min-w-0 max-w-[16rem]"><ChannelSwitcher /></div> : <Brand {...BRAND} className="mr-auto" />}
      {hasChannel && <AddVideos iconOnly />}
      <AccountMenu area="hub" shape="icon" side="bottom" />
    </TopBar>
  );
}

/** Phone, bottom: the three pages of every day, and all the others behind the last button. */
export function HubTabBar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const active = activeHubPath(pathname);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <TabBar label={hub.navigation}>
        {HUB_TABS.map(({ path, label, icon }) => <TabEntry key={path} to={path} label={label} icon={icon} active={path === active} />)}
        <TabButton label={hub.menu} icon={MenuIcon} active={open || !HUB_TABS.some(({ path }) => path === active)} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} />
      </TabBar>
      <Sheet open={open} onOpenChange={setOpen} title={hub.brandArea} className="h-auto max-h-[92dvh]" bodyClassName="px-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <HubNav />
      </Sheet>
    </>
  );
}
