import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, PanelLeft, Search } from 'lucide-react';
import type { CTRUsageAccess } from '../../types/ctr';
import { isProjectWorking, projectCover, useStudioProjects } from '../../hooks/useStudioProjects';
import { shell } from '../copy/shell';
import { cn, IconButton, Kbd, Skeleton, Spinner, Thumb, Tooltip } from '../ui';
import { AccountMenu } from './AccountMenu';
import { Allowance } from './Allowance';
import { activeNavPath, STUDIO_NAV } from './nav';
import { commandKey } from './keys';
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

const row = 'group relative flex h-8 items-center gap-2.5 rounded-lg text-ui-sm font-medium transition-colors duration-150 coarse:h-11';

/** The menu: four places, the latest projects, what is left to spend, the account. */
export function Sidebar({ usageAccess, isLoadingQuota, isCollapsed: rail = false, onToggle, onSearch = () => undefined, onHelp = () => undefined }: SidebarProps) {
  const { pathname } = useLocation();
  const session = useSession();
  const active = activeNavPath(pathname);
  return (
    <aside className={cn('fixed inset-y-0 left-0 z-st-nav flex flex-col bg-st-shell text-st-fg', rail ? 'w-[var(--st-rail)] items-center px-2' : 'w-[var(--st-sidebar)] px-2.5')}>
      <div className={cn('flex h-14 shrink-0 items-center', rail ? 'justify-center' : 'w-full justify-between pl-1.5')}>
        {!rail && (
          <Link to="/ai-thumbnails/generate" aria-label={shell.home} className="flex items-center gap-2 rounded-md">
            <img src="/assets/basetubelogo.png" alt="" width={22} height={22} className="size-[1.375rem]" />
            <span className="text-ui font-semibold tracking-tight">{shell.brand} <span className="font-normal text-st-fg-2">{shell.brandArea}</span></span>
          </Link>
        )}
        {onToggle ? (
          <IconButton size="sm" label={rail ? shell.expand : shell.collapse} keys={`${commandKey} B`} side="right" onClick={onToggle}><PanelLeft aria-hidden="true" /></IconButton>
        ) : rail && (
          <Link to="/ai-thumbnails/generate" aria-label={shell.home} className="rounded-md"><img src="/assets/basetubelogo.png" alt="" width={22} height={22} className="size-[1.375rem]" /></Link>
        )}
      </div>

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
        {STUDIO_NAV.map(({ path, label, icon: Icon, requiresAuth }) => {
          const locked = requiresAuth && session === 'visitor';
          const link = (
            <Link
              key={path}
              to={path}
              aria-current={path === active ? 'page' : undefined}
              aria-label={locked ? shell.nav.signInFirst(label) : rail ? label : undefined}
              className={cn(row, rail ? 'size-9 justify-center coarse:size-11' : 'px-2.5', path === active ? 'bg-st-fill-hover text-st-fg' : 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg')}
            >
              <Icon aria-hidden="true" className={cn('size-4 shrink-0', path === active ? 'text-st-fg' : 'text-st-fg-3 group-hover:text-st-fg-2')} />
              {!rail && <span className="flex-1">{label}</span>}
              {!rail && locked && <Lock aria-hidden="true" className="size-3 text-st-fg-3" />}
            </Link>
          );
          return rail ? <Tooltip key={path} label={label} side="right">{link}</Tooltip> : link;
        })}
      </nav>

      {session === 'member' && !rail ? <Recents pathname={pathname} /> : <div className="flex-1" />}

      <div className={cn('flex shrink-0 flex-col gap-1.5 pb-2.5 pt-2', rail ? 'items-center' : 'w-full')}>
        {session === 'member' && !rail && <ReferralPanel />}
        <Allowance usageAccess={usageAccess} isLoading={isLoadingQuota} rail={rail} />
        <AccountMenu shape={rail ? 'icon' : 'row'} side={rail ? 'right' : 'top'} onHelp={onHelp} />
      </div>
    </aside>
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
                <Link to={path} aria-current={here ? 'page' : undefined} className={cn(row, 'h-9 px-2 font-normal', here ? 'bg-st-fill-hover text-st-fg' : 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg')}>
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
