import React from 'react';
import { ChevronDown, X } from 'lucide-react';
import { hubVideos } from '../../copy/hubVideos';
import { Button, Checkbox, IconButton, Menu, MenuItem, MenuSeparator } from '../../ui';

const words = hubVideos.list;

export interface ListBarProps {
  /** Every video that matches, loaded or not. */
  total: number;
  loaded: number;
  selected: number;
  busy: boolean;
  phone: boolean;
  onSelectAll: (all: boolean) => void;
  onMakePublic: (isPublic: boolean) => void;
  onDelete: () => void;
}

/**
 * The line above the videos: how many there are, or what to do with the ticked ones. It is the
 * same line, at the same height, so ticking a video moves nothing. It stays in view.
 */
export function ListBar({ total, loaded, selected, busy, phone, onSelectAll, onMakePublic, onDelete }: ListBarProps) {
  return (
    <div className="sticky top-[var(--st-page-sticky)] z-20 flex h-14 items-center gap-3 bg-st-surface pl-2 pr-1 sm:px-3">
      <Checkbox
        label={<span className="sr-only">{words.selectAll(loaded)}</span>}
        checked={selected > 0 && selected === loaded}
        mixed={selected > 0 && selected < loaded}
        disabled={busy}
        onChange={onSelectAll}
      />
      <p role="status" className="min-w-0 flex-1 truncate text-ui-sm tabular-nums text-st-fg-2">{selected > 0 ? words.selected(selected) : words.count(total)}</p>
      {selected === 0 ? (
        // The name of the switches under it.
        !phone && <span aria-hidden="true" className="mr-11 text-ui-sm text-st-fg-2 coarse:mr-[3.25rem]">{words.public}</span>
      ) : phone ? (
        <Menu label={words.actions} trigger={<Button size="sm" loading={busy}>{words.actions}<ChevronDown aria-hidden="true" /></Button>}>
          <MenuItem onSelect={() => onMakePublic(true)}>{words.makePublic}</MenuItem>
          <MenuItem onSelect={() => onMakePublic(false)}>{words.makePrivate}</MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger" onSelect={onDelete}>{words.remove}</MenuItem>
        </Menu>
      ) : (
        <>
          <Button size="sm" disabled={busy} onClick={() => onMakePublic(true)}>{words.makePublic}</Button>
          <Button size="sm" disabled={busy} onClick={() => onMakePublic(false)}>{words.makePrivate}</Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={onDelete}>{words.remove}</Button>
        </>
      )}
      {selected > 0 && <IconButton label={words.clear} size="sm" disabled={busy} onClick={() => onSelectAll(false)}><X aria-hidden="true" /></IconButton>}
    </div>
  );
}
