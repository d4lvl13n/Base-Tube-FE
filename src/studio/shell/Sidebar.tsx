import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Search } from 'lucide-react';
import type { CTRUsageAccess } from '../../types/ctr';
import { isProjectWorking, projectCover, useStudioProjects } from '../../hooks/useStudioProjects';
import { shell } from '../copy/shell';
import { cn, IconButton, Kbd, Skeleton, Spinner, Thumb } from '../ui';
import { AccountMenu } from './AccountMenu';
import { Allowance } from './Allowance';
import { activeNavPath, STUDIO_NAV } from './nav';
import { commandKey } from './keys';
import { MenuEntry, MenuFrame, menuRow } from './MenuParts';
import ReferralPanel from './ReferralPanel';
import { useSession } from './useSession';

export interface SidebarProps {
  usageAccess?: CTRUsageAccess | null;
  isLoadingQuota?: boolean;
  /** Icons only. */
  isCollapsed?: boolean;
  /** Missing when the window decides (a narrow one is always icons). */
  onToggle?: () => void;
  onSearch?: () => void;
  onHelp?: () => void;
}

/** Where the brand leads, in the menu and on a phone. */
export const STUDIO_BRAND = { to: '/ai-thumbnails/generate', label: shell.home, area: shell.brandArea };

/** The menu: four places, the latest projects, what is left to spend, the account. */
export function Sidebar({ usageAccess, isLoadingQuota, isCollapsed: rail = false, onToggle, onSearch = () => undefined, onHelp = () => undefined }: SidebarProps) {
  const { pathname } = useLocation();
  const session = useSession();
  const active = activeNavPath(pathname);
  return (
    <MenuFrame brand={STUDIO_BRAND} rail={rail} onToggle={onToggle}>
      <div className={cn('mb-3 flex shrink-0 gap-1.5', rail ? 'flex-col items-center' : 'w-full')}>
        {rail ? (
          <IconButton label={shell.search} keys={`${commandKey} K`} side="right" onClick={onSearch}><Search aria-hidden="true" /></IconButton>
        ) : (
          <button type="button" onClick={onSearch} className="flex h-8 w-full items-center gap-2.5 rounded-lg bg-st-fill px-2.5 text-ui-sm text-st-fg-3 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg-2 coarse:h-11">
            <Search aria-hidden="true" className="size-4" />
            <span className="flex-1 text-left">{shell.search}</span>
            <Kbd>{`${commandKey} K`}</Kbd>
          </button>
        )}
      </div>

      <nav aria-label={shell.mainNavigation} className={cn('shrink-0 space-y-0.5', !rail && 'w-full')}>
        {STUDIO_NAV.map(({ path, label, icon, requiresAuth }) => {
          const locked = requiresAuth && session === 'visitor';
          return (
            <MenuEntry
              key={path}
              to={path}
              label={label}
              icon={icon}
              active={path === active}
              rail={rail}
              name={locked ? shell.nav.signInFirst(label) : undefined}
              trailing={locked && <Lock aria-hidden="true" className="size-3 text-st-fg-3" />}
            />
          );
        })}
      </nav>

      {session === 'member' && !rail ? <Recents pathname={pathname} /> : <div className="flex-1" />}

      <div className={cn('flex shrink-0 flex-col gap-1.5 pb-2.5 pt-2', rail ? 'items-center' : 'w-full')}>
        {session === 'member' && !rail && <ReferralPanel />}
        <Allowance usageAccess={usageAccess} isLoading={isLoadingQuota} rail={rail} />
        <AccountMenu shape={rail ? 'icon' : 'row'} side={rail ? 'right' : 'top'} onHelp={onHelp} />
      </div>
    </MenuFrame>
  );
}

const RECENTS = 8;

/** The projects changed last, one click away from anywhere. */
function Recents({ pathname }: { pathname: string }) {
  const { projects, isPending, isError } = useStudioProjects();
  if (isError || (!isPending && !projects.length)) return <div className="flex-1" />;
  return (
    <section aria-label={shell.recent} className="mt-5 flex min-h-0 w-full flex-1 flex-col">
      <h2 className="px-2.5 pb-1.5 text-ui-xs font-medium text-st-fg-3">{shell.recent}</h2>
      {isPending ? (
        <div className="space-y-1 px-2.5" aria-hidden="true">{[70, 55, 80].map((width) => <Skeleton key={width} className="my-2 h-4" />)}</div>
      ) : (
        <ul className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1 pb-2">
          {projects.slice(0, RECENTS).map((project) => {
            const path = `/ai-thumbnails/projects/${project.id}`;
            const here = pathname.replace(/\/$/, '') === path;
            const cover = projectCover(project);
            return (
              <li key={project.id}>
                <Link to={path} aria-current={here ? 'page' : undefined} className={cn(menuRow, 'h-9 px-2 font-normal', here ? 'bg-st-fill-hover text-st-fg' : 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg')}>
                  {isProjectWorking(project) ? (
                    <span className="grid h-[1.125rem] w-8 shrink-0 place-items-center rounded bg-st-fill"><Spinner className="size-3" /></span>
                  ) : (
                    <Thumb src={cover?.asset?.url} alt="" className="h-[1.125rem] w-8 shrink-0 rounded [&_svg]:size-3" />
                  )}
                  <span className="truncate">{project.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
