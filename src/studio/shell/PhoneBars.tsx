import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Coins, Search } from 'lucide-react';
import type { CTRUsageAccess } from '../../types/ctr';
import { shell } from '../copy/shell';
import { cn, IconButton } from '../ui';
import { AccountMenu } from './AccountMenu';
import { activeNavPath, STUDIO_NAV } from './nav';

/** Phone, top: where you are, what is left to spend, who you are. */
export function PhoneTopBar({ usageAccess, onSearch, onHelp }: { usageAccess?: CTRUsageAccess | null; onSearch: () => void; onHelp: () => void }) {
  const credits = usageAccess?.mode === 'credits' ? usageAccess.creditInfo.available.toLocaleString('en-US') : null;
  return (
    <header className="sticky top-0 z-st-nav flex h-[calc(var(--st-topbar)+env(safe-area-inset-top))] items-center gap-1 bg-st-shell px-3 pt-[env(safe-area-inset-top)]">
      <Link to="/ai-thumbnails/generate" aria-label={shell.home} className="mr-auto flex items-center gap-2 rounded-md">
        <img src="/assets/basetubelogo.png" alt="" width={22} height={22} className="size-[1.375rem]" />
        <span className="text-ui font-semibold tracking-tight">{shell.brand} <span className="font-normal text-st-fg-2">{shell.brandArea}</span></span>
      </Link>
      {credits && (
        <Link to="/ai-thumbnails/settings/credits" aria-label={shell.credits.available(credits)} className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-ui-sm font-medium tabular-nums text-st-fg coarse:h-11">
          <Coins aria-hidden="true" className="size-4 text-st-fg-3" />{credits}
        </Link>
      )}
      <IconButton label={shell.search} tooltip={false} onClick={onSearch}><Search aria-hidden="true" /></IconButton>
      <AccountMenu shape="icon" side="bottom" onHelp={onHelp} />
    </header>
  );
}

/** Phone, bottom: the four places, under the thumb. */
export function PhoneTabBar() {
  const active = activeNavPath(useLocation().pathname);
  return (
    <nav aria-label={shell.mainNavigation} className="fixed inset-x-0 bottom-0 z-st-nav grid grid-cols-4 border-t border-st-line bg-st-shell pb-[env(safe-area-inset-bottom)]">
      {STUDIO_NAV.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          to={path}
          aria-current={path === active ? 'page' : undefined}
          className={cn('flex h-[var(--st-tabbar)] flex-col items-center justify-center gap-1 text-ui-xs font-medium transition-colors duration-150 active:bg-st-fill', path === active ? 'text-st-fg' : 'text-st-fg-3')}
        >
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
