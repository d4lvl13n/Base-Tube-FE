import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Coins, Search } from 'lucide-react';
import type { CTRUsageAccess } from '../../types/ctr';
import { shell } from '../copy/shell';
import { IconButton } from '../ui';
import { AccountMenu } from './AccountMenu';
import { Brand, TabBar, TabEntry, TopBar } from './MenuParts';
import { activeNavPath, STUDIO_NAV } from './nav';
import { STUDIO_BRAND } from './Sidebar';

/** Phone, top: where you are, what is left to spend, who you are. */
export function PhoneTopBar({ usageAccess, onSearch, onHelp }: { usageAccess?: CTRUsageAccess | null; onSearch: () => void; onHelp: () => void }) {
  const credits = usageAccess?.mode === 'credits' ? usageAccess.creditInfo.available.toLocaleString('en-US') : null;
  return (
    <TopBar>
      <Brand {...STUDIO_BRAND} className="mr-auto" />
      {credits && (
        <Link to="/ai-thumbnails/settings/credits" aria-label={shell.credits.available(credits)} className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-ui-sm font-medium tabular-nums text-st-fg coarse:h-11">
          <Coins aria-hidden="true" className="size-4 text-st-fg-3" />{credits}
        </Link>
      )}
      <IconButton label={shell.search} tooltip={false} onClick={onSearch}><Search aria-hidden="true" /></IconButton>
      <AccountMenu shape="icon" side="bottom" onHelp={onHelp} />
    </TopBar>
  );
}

/** Phone, bottom: the four places, under the thumb. */
export function PhoneTabBar() {
  const active = activeNavPath(useLocation().pathname);
  return (
    <TabBar label={shell.mainNavigation}>
      {STUDIO_NAV.map(({ path, label, icon }) => <TabEntry key={path} to={path} label={label} icon={icon} active={path === active} />)}
    </TabBar>
  );
}
