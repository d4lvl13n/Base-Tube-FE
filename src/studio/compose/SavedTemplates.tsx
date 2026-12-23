import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import type { Template } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { Button, Menu, MenuLink } from '../ui';
import { LayoutGlyph } from './LayoutPicker';
import { readTemplates } from './templates';

const address = ({ templateId }: Template) => `/ai-thumbnails/projects/compose?template=${templateId}`;

/** The designs saved in Compose. They are a help here: when they cannot be read, nothing is said. */
export function useSavedTemplates(enabled = true): Template[] {
  const account = useStudioAccount();
  return useQuery({ queryKey: ['thumbnail-studio', account, 'templates'], queryFn: readTemplates, enabled: account !== 'anonymous' && enabled, staleTime: 60_000, retry: false }).data ?? [];
}

/** The saved designs in a row. Pressing one starts a new design from it. */
export function SavedTemplates({ templates, className }: { templates: Template[]; className?: string }) {
  if (!templates.length) return null;
  return (
    <section aria-label={compose.templates} className={className}>
      <h3 className="mb-2 text-ui-sm font-medium text-st-fg">{compose.templates}</h3>
      <ul className="grid gap-1 sm:grid-cols-2">
        {templates.map((template) => (
          <li key={template.templateId}>
            <Link to={address(template)} className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 text-ui-sm text-st-fg transition-colors duration-150 hover:bg-st-fill-hover">
              <LayoutGlyph layout={template.design.layout} division={template.design.division} className="w-14 shrink-0" />
              <span className="min-w-0 truncate">{template.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The same, in a menu beside the way into Compose. */
export function SavedTemplatesMenu() {
  const templates = useSavedTemplates();
  if (!templates.length) return null;
  return (
    <Menu label={compose.templates} align="start" className="max-w-72" trigger={<Button variant="ghost">{compose.templates}<ChevronDown aria-hidden="true" /></Button>}>
      {templates.map((template) => (
        <MenuLink key={template.templateId} to={address(template)} icon={<LayoutGlyph layout={template.design.layout} division={template.design.division} className="!h-auto !w-8" />}>{template.name}</MenuLink>
      ))}
    </Menu>
  );
}
