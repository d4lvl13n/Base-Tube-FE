import React from 'react';
import { ChevronDown, ImagePlus, Layers, ListVideo } from 'lucide-react';
import { library } from '../copy/library';
import { Button, LinkTabs, Menu, MenuLink, PageHeader } from '../ui';

const TABS = [
  { to: '/ai-thumbnails/projects', label: library.tabs.projects },
  { to: '/ai-thumbnails/gallery', label: library.tabs.images },
];

/** The same top on both pages of the library: its name, its two pages, the ways to start. */
export function LibraryHeader({ tools }: { tools?: React.ReactNode }) {
  return (
    <PageHeader
      title={library.title}
      actions={
        <Menu
          label={library.start.label}
          trigger={<Button>{library.start.label}<ChevronDown aria-hidden="true" className="-mr-1 text-st-fg-3" /></Button>}
        >
          <MenuLink to="/ai-thumbnails/generate" icon={<ImagePlus aria-hidden="true" />}>{library.start.create}</MenuLink>
          <MenuLink to="/ai-thumbnails/projects/compose" icon={<Layers aria-hidden="true" />}>{library.start.compose}</MenuLink>
          <MenuLink to="/ai-thumbnails/projects/batch" icon={<ListVideo aria-hidden="true" />}>{library.start.batch}</MenuLink>
        </Menu>
      }
      tabs={
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <LinkTabs label={library.tabs.label} items={TABS} />
          {tools}
        </div>
      }
    />
  );
}
