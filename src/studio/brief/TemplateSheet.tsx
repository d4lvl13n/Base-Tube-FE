import React, { useMemo, useState } from 'react';
import { Button, EmptyState, LoadError, SearchInput, Segmented, Select, Sheet, Skeleton, Thumb } from '../ui';
import { brief as text } from '../copy/brief';
import { common } from '../copy/common';
import { matchesSearch, templateImageUrl, useStudioTemplates, variedTemplates, type StudioTemplate } from './templates';

const FIRST = 24;

export function TemplateCard({ template, onUse, width }: { template: StudioTemplate; onUse: (template: StudioTemplate) => void; width?: 384 | 640 }) {
  return (
    <button
      type="button"
      aria-label={text.useTemplate(template.caption)}
      onClick={() => onUse(template)}
      className="group block w-full rounded-lg transition-transform duration-150 ease-st-out active:scale-[0.98]"
    >
      <Thumb src={templateImageUrl(template, width)} alt={template.alt}>
        <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] outline outline-2 -outline-offset-2 outline-transparent transition-[outline-color] duration-150 group-hover:outline-white" />
      </Thumb>
    </button>
  );
}

/** Every template, by kind, page and words. One click takes the template's look. */
export function TemplateSheet({ open, onOpenChange, onUse }: { open: boolean; onOpenChange: (open: boolean) => void; onUse: (template: StudioTemplate) => void }) {
  const library = useStudioTemplates(open);
  const [kind, setKind] = useState('all');
  const [page, setPage] = useState('all');
  const [search, setSearch] = useState('');
  const [all, setAll] = useState(false);
  const data = library.data;
  const pages = useMemo(() => new Map((data?.pages || []).map((item) => [item.slug, item] as const)), [data]);
  const untouched = kind === 'all' && page === 'all' && !search;
  // Before any choice, one of each page in turn: the first screen shows the range.
  const every = useMemo(() => variedTemplates(data?.templates || [], data?.templates.length || 0), [data]);
  const shown = (untouched ? every : data?.templates || []).filter((template) => {
    const info = pages.get(template.page);
    return (kind === 'all' || info?.category === kind) && (page === 'all' || template.page === page) && matchesSearch(template, info?.name || '', search);
  });
  const visible = all ? shown : shown.slice(0, FIRST);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={text.chooseTemplate} size="lg">
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-2 bg-st-overlay px-1 pb-4">
        <SearchInput label={text.searchTemplates} clearLabel={common.clearSearch} placeholder={text.searchTemplates} value={search} onValueChange={(next) => { setSearch(next); setAll(false); }} className="w-full" />
        {data && data.categories.length > 1 && (
          <Segmented
            label={text.templateKinds}
            value={kind}
            options={[{ value: 'all', label: text.everyKind }, ...data.categories.map((item) => ({ value: item.id, label: item.label }))]}
            onChange={(next) => { setKind(next); setPage('all'); setAll(false); }}
          />
        )}
        {data && (
          <div className="min-w-40 flex-1">
            <Select aria-label={text.templatePages} value={page} onChange={(event) => { setPage(event.target.value); setAll(false); }}>
              <option value="all">{text.everyPage}</option>
              {data.pages.filter((item) => kind === 'all' || item.category === kind).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </Select>
          </div>
        )}
      </div>
      {library.isError ? (
        <LoadError onRetry={() => { void library.refetch(); }} retrying={library.isFetching}>{text.templatesFailed}</LoadError>
      ) : (
        <ul aria-busy={library.isPending} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {library.isPending
            ? Array.from({ length: 12 }, (_, index) => <li key={index}><Skeleton className="aspect-video rounded-lg" /></li>)
            : visible.map((template) => <li key={template.id}><TemplateCard template={template} onUse={onUse} /></li>)}
        </ul>
      )}
      {data && !shown.length && <EmptyState title={text.noTemplate} />}
      {visible.length < shown.length && <div className="mt-5 text-center"><Button onClick={() => setAll(true)}>{common.showMore}</Button></div>}
    </Sheet>
  );
}
