import React from 'react';
import { ListFilter } from 'lucide-react';
import { hubVideos as words } from '../../copy/hubVideos';
import { Button, LiveSearch, Menu, MenuChoices, MenuSeparator } from '../../ui';
import type { VideoFilters, VideoSortOption, VideoVisibilityFilter } from './types';

export const SHOWN: readonly VideoVisibilityFilter[] = ['all', 'public', 'private', 'processing'];
export const ORDERS: readonly VideoSortOption[] = ['newest', 'oldest', 'most_viewed', 'most_liked'];

export interface VideoToolsProps {
  filters: VideoFilters;
  onSearch: (search: string) => void;
  onShow: (visibility: VideoVisibilityFilter) => void;
  onOrder: (order: VideoSortOption) => void;
}

/** Finding a video: a search, and one menu for the rest. Its button says what is shown. */
export function VideoTools({ filters: { q, visibility, sort }, onSearch, onShow, onOrder }: VideoToolsProps) {
  const shown = words.shown[visibility];
  return (
    <div className="mb-3 flex items-center gap-2">
      <LiveSearch label={words.search} value={q} onChange={onSearch} className="flex-1 sm:w-80 sm:flex-none" />
      <Menu
        label={words.filter}
        trigger={(
          <Button className="min-w-0 shrink">
            <ListFilter aria-hidden="true" className="shrink-0 text-st-fg-3" />
            <span className="sr-only">{words.filter}: </span>
            <span className="truncate">{sort === 'newest' ? shown : words.shownThenOrder(shown, words.orders[sort])}</span>
          </Button>
        )}
      >
        <MenuChoices value={visibility} onChange={onShow} options={SHOWN.map((value) => ({ value, label: words.shown[value] }))} />
        <MenuSeparator />
        <MenuChoices value={sort} onChange={onOrder} options={ORDERS.map((value) => ({ value, label: words.orders[value] }))} />
      </Menu>
    </div>
  );
}
