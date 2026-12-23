import React from 'react';
import { Search, UsersRound } from 'lucide-react';
import { site } from '../../copy/site';
import { cn } from '../../ui';
import type { SearchBox } from './useSearchBox';

/** What exists that looks like the words typed. The field keeps the focus, so a press here must not take it. */
export function Suggestions({ box, className }: { box: SearchBox; className?: string }) {
  return (
    <ul id={box.listId} role="listbox" aria-label={site.search.suggestions} onMouseDown={(event) => event.preventDefault()} className={cn('p-1', className)}>
      {box.options.map((option, index) => {
        const Icon = option.kind === 'title' ? Search : UsersRound;
        return (
          <li
            key={option.key}
            id={box.optionId(index)}
            role="option"
            aria-selected={index === box.active}
            onClick={() => box.choose(option)}
            onPointerMove={() => { if (index !== box.active) box.setActive(index); }}
            className={cn('flex min-h-9 cursor-default select-none items-center gap-2.5 rounded-lg px-2.5 text-ui-sm text-st-fg coarse:min-h-11', index === box.active && 'bg-st-fill-hover')}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
            <span className="min-w-0 flex-1 truncate">{option.kind === 'channel' && <span className="sr-only">{site.search.channel} </span>}{option.label}</span>
            {option.kind === 'channel' && option.handle && <span className="max-w-[45%] shrink-0 truncate text-st-fg-3">@{option.handle}</span>}
          </li>
        );
      })}
    </ul>
  );
}
