import React, { useMemo, useRef, useState } from 'react';
import { Button, EmptyState, LoadError, SearchInput, Select, Sheet, Skeleton, Thumb } from '../ui';
import { SavedTemplates, useSavedTemplates } from '../compose/SavedTemplates';
import { brief as text } from '../copy/brief';
import { common } from '../copy/common';
import { saysAll } from '../search';
import { closeTemplates, INTENTS, searchTemplates, templateImageUrl, useStudioTemplates, variedTemplates, type StudioTemplate, type TemplateIntent } from './templates';

const FIRST = 24;
/** Fewer results than this get other looks under them: any look can serve any subject. */
const FEW = 9;
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3';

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

/** Every template, by what the video does, by topic and by words. One click takes the template's look. */
export function TemplateSheet({ open, onOpenChange, onUse }: { open: boolean; onOpenChange: (open: boolean) => void; onUse: (template: StudioTemplate) => void }) {
  const library = useStudioTemplates(open);
  const saved = useSavedTemplates(open);
  const searchBox = useRef<HTMLInputElement>(null);
  const [intent, setIntent] = useState<TemplateIntent | 'all'>('all');
  const [page, setPage] = useState('all');
  const [search, setSearch] = useState('');
  const [all, setAll] = useState(false);
  const data = library.data;
  // One of each topic in turn: the first screen shows the range.
  const every = useMemo(() => variedTemplates(data?.templates || [], data?.templates.length || 0), [data]);
  const topics = useMemo(() => [...(data?.pages || [])].sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const shown = searchTemplates(every.filter((template) => (intent === 'all' || template.intent === intent) && (page === 'all' || template.page === page)), topics, search);
  const visible = all ? shown : shown.slice(0, FIRST);
  const named = saved.filter(({ name }) => saysAll(name, search));
  // The creator's own templates have no type and no topic: they are looked for by name alone.
  const byName = intent === 'all' && page === 'all';
  const nothing = Boolean(data) && !shown.length && !(byName && named.length);
  const others = data && shown.length < FEW ? closeTemplates(shown, every, FEW + 3) : [];
  // The creator's own come first. When the search finds nothing at all, they are all there.
  const mine = byName ? (nothing ? saved : named) : [];
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={text.chooseTemplate} size="lg" initialFocus={searchBox}>
      <div className="sticky top-0 z-10 -mx-1 grid gap-2 bg-st-overlay px-1 pb-4 sm:grid-cols-2">
        <SearchInput ref={searchBox} label={text.searchTemplates} clearLabel={common.clearSearch} placeholder={text.searchPlaceholder} value={search} onValueChange={(next) => { setSearch(next); setAll(false); }} className="sm:col-span-2" />
        <Select aria-label={text.templateIntent} value={intent} onChange={(event) => { setIntent(event.target.value as TemplateIntent | 'all'); setAll(false); }}>
          <option value="all">{text.everyIntent}</option>
          {INTENTS.map((value) => <option key={value} value={value}>{text.intents[value]}</option>)}
        </Select>
        <Select aria-label={text.templatePages} value={page} onChange={(event) => { setPage(event.target.value); setAll(false); }}>
          <option value="all">{text.everyPage}</option>
          {topics.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </Select>
      </div>
      {nothing && <EmptyState title={text.noTemplate} />}
      <SavedTemplates templates={mine} className="mb-6" />
      {library.isError ? (
        <LoadError onRetry={() => { void library.refetch(); }} retrying={library.isFetching}>{text.templatesFailed}</LoadError>
      ) : (
        <ul aria-busy={library.isPending} className={GRID}>
          {library.isPending
            ? Array.from({ length: 12 }, (_, index) => <li key={index}><Skeleton className="aspect-video rounded-lg" /></li>)
            : visible.map((template) => <li key={template.id}><TemplateCard template={template} onUse={onUse} /></li>)}
        </ul>
      )}
      {visible.length < shown.length && <div className="mt-5 text-center"><Button onClick={() => setAll(true)}>{common.showMore}</Button></div>}
      {others.length > 0 && (
        <section aria-label={text.otherTemplates} className="mt-8">
          <h3 className="mb-3 text-ui-sm font-medium text-st-fg">{text.otherTemplates}</h3>
          <ul className={GRID}>{others.map((template) => <li key={template.id}><TemplateCard template={template} onUse={onUse} /></li>)}</ul>
        </section>
      )}
    </Sheet>
  );
}
