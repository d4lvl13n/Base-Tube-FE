import React from 'react';
import { ArrowLeft, Bookmark, Columns2, Ellipsis, Image, LayoutGrid, Layers, Lightbulb, Palette, RefreshCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { project as text } from '../copy/project';
import { Tip } from '../tips/Tip';
import { buttonClass, cn, Menu, MenuItem, MenuLink, MenuSeparator, IconButton, Segmented, Tooltip, YouTubeLogo } from '../ui';
import type { View } from './address';
import { DownloadMenu } from './DownloadMenu';
import { ProjectName, SaveState } from './ProjectName';
import { useWorkspace } from './useWorkspace';

const LIBRARY = '/ai-thumbnails/projects';

export function ProjectHeader() {
  return (
    <header className="flex min-h-[var(--st-topbar)] shrink-0 items-center gap-2 px-2 sm:px-3">
      <Tooltip label={text.toLibrary}>
        <Link to={LIBRARY} aria-label={text.toLibrary} className={buttonClass({ variant: 'ghost' }, 'w-9 px-0 coarse:w-11 [&_svg]:size-[1.125rem]')}><ArrowLeft aria-hidden="true" /></Link>
      </Tooltip>
      <div className="flex min-w-0 flex-1 items-center gap-1.5"><ProjectName /><SaveState /></div>
      <ViewSwitch className="max-lg:hidden" />
      <div className="flex shrink-0 items-center gap-2">
        <DownloadMenu />
        <MoreMenu />
      </div>
    </header>
  );
}

const ICONS: Record<View, React.ReactNode> = {
  ideas: <Lightbulb aria-hidden="true" />,
  all: <LayoutGrid aria-hidden="true" />,
  one: <Image aria-hidden="true" />,
  compare: <Columns2 aria-hidden="true" />,
  youtube: <YouTubeLogo label="" className="h-3.5 w-auto" />,
};

const KEYS: Partial<Record<View, string>> = { compare: 'C', youtube: 'Y' };

/** The ways to look at the thumbnails. */
export function ViewSwitch({ className }: { className?: string }) {
  const { view, go, versions, tiles, current, ideas, creation, data, shape } = useWorkspace();
  if (!current && !(ideas.cards.length && tiles.length)) return null;
  const views: View[] = [...(ideas.cards.length || view === 'ideas' ? ['ideas' as const] : []), ...(tiles.length > 1 || !current ? ['all' as const] : []), ...(current ? ['one' as const] : []), ...(versions.length > 1 ? ['compare' as const] : []), ...(current ? ['youtube' as const] : [])];
  // Several to choose from, none kept, and all of them made. YouTube tests 16:9 thumbnails only.
  const choosing = (view === 'all' || view === 'one') && versions.length > 1 && shape === 'landscape' && !data.selectedVersionId && !creation && tiles.every((tile) => tile.version || tile.operation);
  return (
    <Tip id="compare" when={choosing} at={`[aria-label="${text.views.compare}"]`} className={cn('flex shrink-0', className)}>
      <Segmented
        label={text.views.label}
        value={view}
        onChange={(next) => go({ view: next, version: next === 'all' || next === 'ideas' || !current ? null : current.id, ...(next === 'ideas' && { tab: null }) })}
        options={views.map((value) => ({ value, label: '', icon: ICONS[value], 'aria-label': text.views[value], keys: KEYS[value] }))}
      />
    </Tip>
  );
}

function MoreMenu() {
  const { target, data, saveLook, reuseLook, openStyles } = useWorkspace();
  return (
    <Menu label={text.more} trigger={<IconButton label={text.more}><Ellipsis aria-hidden="true" /></IconButton>}>
      {target && <MenuItem icon={<Bookmark aria-hidden="true" />} onSelect={() => saveLook(target)}>{text.saveStyle}</MenuItem>}
      {target && <MenuItem icon={<RefreshCcw aria-hidden="true" />} onSelect={() => reuseLook(target)}>{text.download.reuse}</MenuItem>}
      <MenuItem icon={<Palette aria-hidden="true" />} onSelect={() => openStyles()}>{text.styles}</MenuItem>
      <MenuSeparator />
      <MenuLink icon={<Layers aria-hidden="true" />} to={`/ai-thumbnails/projects/batch?projects=${data.id}`}>{text.shareAcross}</MenuLink>
    </Menu>
  );
}
