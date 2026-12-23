import React from 'react';
import { ListFilter } from 'lucide-react';
import { hubGallery as words } from '../../copy/hubGallery';
import { Button, LiveSearch, Menu, MenuChoices, MenuSeparator } from '../../ui';
import type { GalleryFilter, GalleryOrder, GalleryUse } from './useGallery';

export const USES: readonly GalleryUse[] = ['all', 'used', 'unused'];
export const ORDERS: readonly GalleryOrder[] = ['newest', 'oldest', 'downloads'];

export interface GalleryToolsProps extends GalleryFilter {
  onSearch: (search: string) => void;
  onUse: (use: GalleryUse) => void;
  onOrder: (order: GalleryOrder) => void;
}

/** Finding a thumbnail: a search, and one menu for the rest. Its button says what is shown. */
export function GalleryTools({ search, use, order, onSearch, onUse, onOrder }: GalleryToolsProps) {
  const shown = words.uses[use];
  return (
    <div className="flex items-center gap-2">
      <LiveSearch label={words.search} value={search} onChange={onSearch} className="flex-1 sm:w-80 sm:flex-none" />
      <Menu
        label={words.filter}
        trigger={(
          <Button className="min-w-0 shrink">
            <ListFilter aria-hidden="true" className="shrink-0 text-st-fg-3" />
            <span className="sr-only">{words.filter}: </span>
            <span className="truncate">{order === 'newest' ? shown : words.useThenOrder(shown, words.orders[order])}</span>
          </Button>
        )}
      >
        <MenuChoices value={use} onChange={onUse} options={USES.map((value) => ({ value, label: words.uses[value] }))} />
        <MenuSeparator />
        <MenuChoices value={order} onChange={onOrder} options={ORDERS.map((value) => ({ value, label: words.orders[value] }))} />
      </Menu>
    </div>
  );
}
