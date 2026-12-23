import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import type { Template } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { toast } from '../ui';
import type { Composition } from './useComposition';

/** Twenty a page: far more than anyone names. */
const PAGES = 5;

/** Every saved template, the last one first. */
export async function readTemplates(): Promise<Template[]> {
  const found: Template[] = [];
  for (let page: number | null = 1; page && page <= PAGES;) {
    const read: Awaited<ReturnType<typeof thumbnailStudioApi.designLibrary>> = await thumbnailStudioApi.designLibrary({ include: 'templates', page });
    found.push(...read.templates);
    page = read.nextPage;
  }
  return found;
}

/**
 * `?template=<id>`: a template picked in the search starts a new design. The address then forgets
 * it, so that a reload keeps the work done since. Returns whether it is still on its way.
 */
export function useTemplateInAddress({ readable, templates, startFrom }: Composition): boolean {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('template');
  const latest = useRef({ items: templates.items, startFrom, setParams });
  latest.current = { items: templates.items, startFrom, setParams };
  useEffect(() => {
    if (!wanted || !readable) return undefined;
    let current = true;
    const isIt = (template: Template) => template.templateId === wanted;
    const open = async () => {
      const template = latest.current.items.find(isIt) ?? (await readTemplates().catch(() => [])).find(isIt);
      if (!current) return;
      if (template) latest.current.startFrom(template);
      else toast.error(compose.templateFailed);
      latest.current.setParams((address) => { const next = new URLSearchParams(address); next.delete('template'); return next; }, { replace: true });
    };
    void open();
    return () => { current = false; };
  }, [wanted, readable]);
  return Boolean(wanted);
}
