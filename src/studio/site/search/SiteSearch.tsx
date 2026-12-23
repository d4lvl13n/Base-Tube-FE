import React, { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Search } from 'lucide-react';
import { site } from '../../copy/site';
import { isTyping } from '../../shell/keys';
import { cn, IconButton, Kbd, useFocusReturn } from '../../ui';
import { Suggestions } from './Suggestions';
import { useSearchBox } from './useSearchBox';

const words = site.search;
/** The key that goes to the search, as on most sites. */
const KEY = '/';

/** Runs `go` when `/` is pressed outside a field. */
function useSearchKey(go: () => void) {
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== KEY || event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/**
 * Opens the search over the page. `named`: with its word and its key beside the icon, where there is
 * room, because finding something is what most people come for.
 */
export function SearchButton({ named = false }: { named?: boolean }) {
  const [open, setOpen] = useState(false);
  useSearchKey(() => setOpen(true));
  const press = { 'aria-haspopup': 'dialog' as const, onClick: () => setOpen(true) };
  return (
    <>
      {named
        ? <button type="button" aria-label={words.label} {...press} className="flex h-9 items-center gap-2 bg-st-fill px-3 text-ui-sm text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-active hover:text-st-fg coarse:h-11"><Search aria-hidden="true" className="size-4" /><span aria-hidden="true">{words.short}</span><Kbd>{KEY}</Kbd></button>
        : <IconButton label={words.label} tooltip={false} {...press}><Search aria-hidden="true" /></IconButton>}
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** At the top of the window, where a phone's keyboard leaves it in view. It opens at once, without moving. */
function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const focus = useFocusReturn(input);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-st-overlay bg-black/50" />
        <Dialog.Content {...focus} data-layer="dialog" aria-describedby={undefined} className="studio fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-st-overlay mx-auto max-w-[40rem] overflow-hidden rounded-xl bg-st-overlay shadow-st-float outline-none sm:top-4">
          <Dialog.Title className="sr-only">{words.label}</Dialog.Title>
          <DialogSearch input={input} onLeave={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DialogSearch({ input, onLeave }: { input: React.RefObject<HTMLInputElement>; onLeave: () => void }) {
  const box = useSearchBox({ onLeave });
  const { onValueChange, ...field } = box.field;
  return (
    <div role="search">
      <div className={cn('flex items-center gap-3 px-4', box.open && 'border-b border-st-line')}>
        <Search aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          aria-label={words.label}
          placeholder={words.label}
          className="h-[3.25rem] w-full bg-transparent text-title font-normal text-st-fg outline-none"
          {...field}
          onChange={(event) => onValueChange(event.target.value)}
        />
      </div>
      {box.open && <Suggestions box={box} className="max-h-[min(25rem,60dvh)] overflow-y-auto overscroll-contain" />}
    </div>
  );
}
