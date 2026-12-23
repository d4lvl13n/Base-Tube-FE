import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import type { LucideIcon } from 'lucide-react';
import { CreditCard, History, ImagePlus, Images, Layers, Palette, ScanSearch, Search, SquareStack, TvMinimalPlay } from 'lucide-react';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { projectCover, useStudioProjects } from '../../hooks/useStudioProjects';
import { LayoutGlyph } from '../compose/LayoutPicker';
import { readTemplates } from '../compose/templates';
import { shell } from '../copy/shell';
import { Thumb, useFocusReturn } from '../ui';
import { STUDIO_NAV } from './nav';
import { useSession } from './useSession';

interface Entry { to: string; label: string; icon: LucideIcon; member?: boolean }

const text = shell.command;
const ACTIONS: Entry[] = [
  { to: '/ai-thumbnails/generate', label: text.newThumbnail, icon: ImagePlus },
  { to: '/ai-thumbnails/audit', label: text.auditThumbnail, icon: ScanSearch },
  { to: '/ai-thumbnails/channel-audit', label: text.auditChannel, icon: TvMinimalPlay },
  { to: '/ai-thumbnails/projects/compose', label: text.compose, icon: Layers, member: true },
  { to: '/ai-thumbnails/projects/batch', label: text.batch, icon: SquareStack, member: true },
];
const PAGES: Entry[] = [
  ...STUDIO_NAV.map(({ path, label, icon, requiresAuth }) => ({ to: path, label, icon, member: requiresAuth })),
  { to: '/ai-thumbnails/gallery', label: text.images, icon: Images, member: true },
  { to: '/ai-thumbnails/history', label: text.history, icon: History, member: true },
  { to: '/ai-thumbnails/projects/profiles', label: text.channelStyles, icon: Palette, member: true },
  { to: '/ai-thumbnails/pricing', label: text.pricing, icon: CreditCard },
];

const item = 'flex h-11 cursor-default select-none items-center gap-3 rounded-lg px-3 text-ui text-st-fg data-[selected=true]:bg-st-fill-hover';
const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-ui-xs [&_[cmdk-group-heading]]:text-st-fg-3';

/** ⌘K. Opens and closes at once: it is used too often to be watched moving. */
export default function CommandBar({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const member = useSession() === 'member';
  const { projects } = useStudioProjects({ enabled: member && open });
  const [query, setQuery] = useState('');
  const account = useStudioAccount();
  // Read once something is typed: most of the time a page or a project is what is looked for.
  const templates = useQuery({ queryKey: ['thumbnail-studio', account, 'templates'], queryFn: readTemplates, enabled: member && open && Boolean(query.trim()), staleTime: 60_000, retry: false });
  const focus = useFocusReturn();
  const go = (to: string) => { onOpenChange(false); setQuery(''); navigate(to); };
  const entries = (list: Entry[]) => list.filter((entry) => member || !entry.member).map(({ to, label, icon: Icon }) => (
    <Command.Item key={to} value={`${label} ${to}`} onSelect={() => go(to)} className={item}>
      <Icon aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
      <span className="truncate">{label}</span>
    </Command.Item>
  ));
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) setQuery(''); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-st-overlay bg-black/50" />
        <Dialog.Content {...focus} aria-describedby={undefined} className="studio fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-st-overlay mx-auto max-w-[40rem] overflow-hidden rounded-xl bg-st-overlay shadow-st-float outline-none sm:top-[14vh]">
          <Dialog.Title className="sr-only">{text.title}</Dialog.Title>
          <Command label={text.title} loop className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-st-line px-4">
              <Search aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
              <Command.Input value={query} onValueChange={setQuery} placeholder={text.placeholder} className="h-[3.25rem] w-full bg-transparent text-title font-normal text-st-fg outline-none" />
            </div>
            <Command.List className="max-h-[min(25rem,60dvh)] overflow-y-auto overscroll-contain p-1.5">
              <Command.Empty className="px-3 py-10 text-center text-ui text-st-fg-2">{text.empty}</Command.Empty>
              {projects.length > 0 && (
                <Command.Group heading={text.projects} className={group}>
                  {projects.slice(0, query ? undefined : 4).map((project) => (
                    <Command.Item key={project.id} value={`${project.name} ${project.id}`} onSelect={() => go(`/ai-thumbnails/projects/${project.id}`)} className={item}>
                      <Thumb src={projectCover(project)?.asset?.url} alt="" className="h-6 w-[2.625rem] shrink-0 rounded [&_svg]:size-3.5" />
                      <span className="min-w-0 flex-1 truncate">{project.name}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {Boolean(query.trim()) && Boolean(templates.data?.length) && (
                <Command.Group heading={text.templates} className={group}>
                  {templates.data!.map(({ templateId, name, design }) => (
                    <Command.Item key={templateId} value={`${text.template} ${name} ${templateId}`} onSelect={() => go(`/ai-thumbnails/projects/compose?template=${templateId}`)} className={item}>
                      <LayoutGlyph layout={design.layout} division={design.division} className="h-6 w-[2.625rem] shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{name}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading={text.actions} className={group}>{entries(ACTIONS)}</Command.Group>
              <Command.Group heading={text.pages} className={group}>{entries(PAGES)}</Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
