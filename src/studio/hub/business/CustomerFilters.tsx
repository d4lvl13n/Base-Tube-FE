import React from 'react';
import { ListFilter } from 'lucide-react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PassRow } from '../../../types/creatorBusiness';
import { Button, Field, LiveSearch, Popover, Select } from '../../ui';
import { ACCESS_VALUES, activeFilterCount, SOURCE_VALUES, type CustomerState } from './businessUrlState';
import type { BusinessScope } from './useBusinessScope';

const words = hubBusiness.customers;
const { filter } = words;
const ANY = 'any';

interface Choice { key: string; label: string; any: string; value: string | null; options: ReadonlyArray<{ value: string; label: string }> }

function choices(state: CustomerState, passes: readonly PassRow[]): Choice[] {
  const pass = passes.map(({ passId, title }) => ({ value: passId, label: title || hubBusiness.untitledPass }));
  // A pass named in the address stays chosen, also when the list has not answered.
  if (state.passId && !pass.some(({ value }) => value === state.passId)) pass.push({ value: state.passId, label: filter.pass.chosen });
  return [
    { key: 'pass', ...filter.pass, value: state.passId, options: pass },
    { key: 'access', ...filter.access, value: state.access, options: ACCESS_VALUES.map((value) => ({ value, label: words.access[value] })) },
    { key: 'buyer', ...filter.buyer, value: state.buyerType, options: [{ value: 'new', label: filter.buyer.new }, { value: 'returning', label: filter.buyer.returning }] },
    { key: 'contact', ...filter.contact, value: state.canContact === null ? null : state.canContact ? 'yes' : 'no', options: [{ value: 'yes', label: filter.contact.yes }, { value: 'no', label: filter.contact.no }] },
    { key: 'opened', ...filter.opened, value: state.opened, options: [{ value: 'opened', label: filter.opened.opened }, { value: 'never', label: filter.opened.never }] },
    { key: 'source', ...filter.source, value: state.source, options: SOURCE_VALUES.map((value) => ({ value, label: filter.source.values[value] })) },
  ];
}

interface CustomerFiltersProps {
  state: CustomerState;
  scope: BusinessScope;
  passes: readonly PassRow[];
  /** Currencies customers paid in. Asked for only when sorting by earnings: amounts of two currencies are not compared. */
  currencies: readonly string[];
  sortCurrency: string | null;
  onClear: () => void;
}

/** Search, filters and order of the customers, all kept in the address. */
export function CustomerFilters({ state, scope, passes, currencies, sortCurrency, onClear }: CustomerFiltersProps) {
  const active = activeFilterCount(state);
  const set = (patch: Record<string, string | null>) => scope.update(patch, { resetPage: true });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LiveSearch
        label={words.search}
        value={state.search}
        onChange={(text) => scope.update({ q: text.trim() || null }, { resetPage: true, replace: true })}
        className="min-w-0 flex-1 sm:w-80 sm:flex-none"
      />
      <Popover
        label={words.filters}
        trigger={<Button><ListFilter aria-hidden="true" className="text-st-fg-3" />{active ? words.filtersOn(active) : words.filters}</Button>}
      >
        <div className="space-y-4">
          {choices(state, passes).map(({ key, label, any, value, options }) => (
            <Field key={key} label={label}>
              <Select value={value ?? ANY} onChange={(event) => set({ [key]: event.target.value === ANY ? null : event.target.value })}>
                <option value={ANY}>{any}</option>
                {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            </Field>
          ))}
          {active > 0 && <Button size="sm" variant="ghost" onClick={onClear}>{words.clear}</Button>}
        </div>
      </Popover>
      {/* The columns sort where they are drawn; a phone draws two of them. */}
      <Select
        aria-label={words.sort}
        value={`${state.sort}:${state.dir}`}
        onChange={(event) => { const [sort, dir] = event.target.value.split(':'); set({ sort, dir }); }}
        className="lg:hidden sm:w-auto"
      >
        {Object.entries(words.sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select>
      {state.sort === 'total_paid' && currencies.length > 1 && (
        <Select aria-label={words.sortCurrency} value={sortCurrency ?? currencies[0]} onChange={(event) => set({ cur: event.target.value })} className="w-auto">
          {currencies.map((currency) => <option key={currency} value={currency}>{words.inCurrency(currency)}</option>)}
        </Select>
      )}
    </div>
  );
}
