import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { SearchFacets } from '@basetube/api';
import { site } from '../../copy/site';
import { Button, Checkbox, Field, floatingItem, Popover, Select } from '../../ui';
import { countFilters, DURATION_BUCKETS, NO_FILTER, toggleCategory, type DurationBucketId, type SearchFilters } from './searchParams';

const words = site.search;

export interface FiltersProps {
  filters: SearchFilters;
  /** The categories found in these results, so that each choice leads somewhere. */
  facets: SearchFacets | null | undefined;
  onChange: (filters: SearchFilters) => void;
}

/** What narrows the results, behind one button of the floating bar. */
export function Filters({ filters, facets, onChange }: FiltersProps) {
  const found = Object.entries(facets?.categories ?? {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  // One already chosen stays in the list, to be taken off, even where nothing matches it any more.
  const categories = [...found, ...filters.categories.filter((name) => !found.some(([other]) => other === name)).map((name) => [name, 0] as [string, number])];
  const chosen = countFilters(filters);
  return (
    <Popover side="top" align="end" label={words.filters} className="w-72" trigger={<Button className={floatingItem}><SlidersHorizontal aria-hidden="true" />{chosen ? words.filtersChosen(chosen) : words.filters}</Button>}>
      <div className="space-y-5">
        <Field label={words.length}>
          <Select value={filters.duration ?? ''} onChange={(event) => onChange({ ...filters, duration: (event.target.value || null) as DurationBucketId | null })}>
            <option value="">{words.lengths.any}</option>
            {DURATION_BUCKETS.map(({ id }) => <option key={id} value={id}>{words.lengths[id]}</option>)}
          </Select>
        </Field>
        {categories.length > 0 && (
          <fieldset>
            <legend className="mb-2.5 text-ui-sm font-medium text-st-fg">{words.categories}</legend>
            <ul className="space-y-3">
              {categories.map(([name, count]) => (
                <li key={name} className="flex items-start justify-between gap-4">
                  <Checkbox label={name} checked={filters.categories.includes(name)} onChange={() => onChange({ ...filters, categories: toggleCategory(filters.categories, name) })} />
                  <span aria-hidden="true" className="text-ui-sm tabular-nums text-st-fg-3">{count}</span>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        {chosen > 0 && <Button className="w-full" onClick={() => onChange({ ...filters, ...NO_FILTER })}>{words.clear}</Button>}
      </div>
    </Popover>
  );
}
