import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { site } from '../copy/site';
import { AccountMenu } from '../shell/AccountMenu';
import { cn, IconButton, Menu, MenuLink, Tooltip } from '../ui';
import { activeSitePath, CREATE_NAV, HOME, SITE_NAV } from './nav';
import { SearchButton } from './search/SiteSearch';

const place = 'flex h-9 items-center gap-2 rounded-full text-ui-sm font-medium transition-colors duration-150 coarse:h-11';

/**
 * The menu of the public pages: one bar that floats over them, so a picture can have the whole
 * window. The menu on the side belongs to the parts where people make things.
 */
export function Dock({ className }: { className?: string }) {
  const active = activeSitePath(useLocation().pathname);
  return (
    <nav aria-label={site.navigation} className={cn('flex items-center gap-0.5 rounded-full bg-st-overlay p-1 shadow-st-float [&_button]:rounded-full', className)}>
      {SITE_NAV.map(({ path, label, icon: Icon }) => {
        const here = path === active;
        const link = (
          <Link to={path} aria-current={here ? 'page' : undefined} aria-label={path === HOME ? site.brandHome : label} className={cn(place, here ? 'bg-st-fill-active pl-2.5 pr-3.5 text-st-fg' : 'w-9 justify-center text-st-fg-2 hover:bg-st-fill-hover hover:text-st-fg coarse:w-11')}>
            {path === HOME ? <img src="/assets/basetubelogo.png" alt="" width={22} height={22} /> : <Icon aria-hidden="true" className="size-[1.125rem]" />}
            {here && <span aria-hidden="true">{label}</span>}
          </Link>
        );
        // The place where the person is has its name beside it.
        return here ? <React.Fragment key={path}>{link}</React.Fragment> : <Tooltip key={path} label={label} side="bottom">{link}</Tooltip>;
      })}
      <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-st-line-strong" />
      <SearchButton named />
      <Menu label={site.create} align="center" trigger={<IconButton label={site.create} side="bottom"><Plus aria-hidden="true" /></IconButton>}>
        {CREATE_NAV.map(({ path, label, icon: Icon }) => <MenuLink key={path} to={path} icon={<Icon aria-hidden="true" />}>{label}</MenuLink>)}
      </Menu>
      <AccountMenu area="site" shape="icon" side="bottom" />
    </nav>
  );
}
