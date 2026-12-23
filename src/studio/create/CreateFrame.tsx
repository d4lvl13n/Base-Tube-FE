import React, { useRef, useState } from 'react';
import { Page } from '../ui';
import { create as text } from '../copy/create';
import type { StudioTemplate } from '../brief/templates';
import { templateDirection } from '../brief/templates';
import type { Brief } from '../brief/useBrief';
import { TemplateRow } from './TemplateRow';
import type { ComposerProps } from './Composer';

/** The Create page: one question, one box, and thumbnails to start from. */
export function CreateFrame({ above, below, children, onUseTemplate }: {
  above?: React.ReactNode;
  below?: React.ReactNode;
  children: React.ReactNode;
  onUseTemplate: (template: StudioTemplate) => void;
}) {
  return (
    <Page>
      <div className="mx-auto w-full max-w-[47.5rem] pt-4 md:pt-[8vh]">
        <h1 className="mb-7 text-center text-hero font-semibold text-st-fg">{text.heading}</h1>
        <div className="flex flex-col gap-3">
          {above}
          {children}
          {below}
        </div>
      </div>
      <div className="mt-14 md:mt-20"><TemplateRow onUse={onUseTemplate} /></div>
    </Page>
  );
}

/**
 * Takes a template's look, never its story or its words. The settings it filled open, and the
 * first thing left to write gets the focus.
 */
export function useTemplateFill(brief: Brief) {
  const [openTray, setOpenTray] = useState<ComposerProps['openTray']>();
  const box = useRef<HTMLDivElement>(null);
  const fill = (template: StudioTemplate) => {
    brief.patch({ visualDirection: templateDirection(template) });
    setOpenTray({ tray: 'image', at: Date.now() });
    const next = brief.value.videoTitle.trim() ? '[data-fill="scene"]' : 'textarea';
    // Once the settings are open.
    window.setTimeout(() => {
      box.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      box.current?.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
    }, 60);
  };
  return { fill, openTray, box };
}
