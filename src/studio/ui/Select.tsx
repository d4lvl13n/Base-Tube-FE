import React, { useEffect, useId, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';

interface Option { value: string; label: string; disabled: boolean }

function readOptions(children: React.ReactNode): Option[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement(child)) return [];
    const props = child.props as { value?: string | number; children?: React.ReactNode; disabled?: boolean };
    if (child.type === React.Fragment) return readOptions(props.children);
    if (child.type !== 'option') return [];
    const label = React.Children.toArray(props.children).join('');
    return [{ value: String(props.value ?? label), label, disabled: Boolean(props.disabled) }];
  });
}

const labelOf = (button: HTMLButtonElement | null) => button?.labels?.[0]?.textContent ?? undefined;

export interface SelectProps {
  value: string | number;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  /** Plain `<option>` elements, as in a native select. */
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
  required?: boolean;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

const TYPE_AHEAD_MS = 600;

/** One choice in a list, used like a native select. It also works inside a dialog. */
export function Select({ value, onChange, children, disabled = false, className, required = false, ...field }: SelectProps) {
  const options = readOptions(children);
  const chosen = options.findIndex((option) => option.value === String(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const id = useId();
  const optionId = (index: number) => `${id}-${index}`;

  const change = (next: boolean) => {
    if (next) setActive(chosen >= 0 ? chosen : options.findIndex((option) => !option.disabled));
    setOpen(next);
  };
  const choose = (option?: Option) => {
    if (!option || option.disabled) return;
    setOpen(false);
    if (option.value !== String(value)) onChange({ target: { value: option.value } } as React.ChangeEvent<HTMLSelectElement>);
  };
  /** The next option that can be chosen, from `start`, going `step`. */
  const seek = (start: number, step: 1 | -1) => {
    for (let index = start; index >= 0 && index < options.length; index += step) if (!options[index].disabled) { setActive(index); return; }
  };
  const typeAhead = (letter: string) => {
    const now = Date.now();
    const text = (now - typed.current.at < TYPE_AHEAD_MS ? typed.current.text : '') + letter.toLowerCase();
    typed.current = { text, at: now };
    const found = options.findIndex((option) => !option.disabled && option.label.toLowerCase().startsWith(text));
    if (found >= 0) setActive(found);
  };

  useEffect(() => {
    if (open && active >= 0) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  const onListKey = (event: React.KeyboardEvent) => {
    const steps: Record<string, () => void> = {
      ArrowDown: () => seek(active + 1, 1),
      ArrowUp: () => seek(active - 1, -1),
      Home: () => seek(0, 1),
      End: () => seek(options.length - 1, -1),
      Enter: () => choose(options[active]),
      ' ': () => (Date.now() - typed.current.at < TYPE_AHEAD_MS ? typeAhead(' ') : choose(options[active])),
      Tab: () => setOpen(false),
    };
    if (steps[event.key]) {
      event.preventDefault();
      steps[event.key]();
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) typeAhead(event.key);
  };

  return (
    <Popover.Root open={open && !disabled} onOpenChange={change}>
      <Popover.Trigger asChild>
        <button
          {...field}
          ref={button}
          type="button"
          // Its label is its name, and the choice inside is its value.
          role="combobox"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-controls={open ? `${id}-list` : undefined}
          aria-required={required || undefined}
          onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); change(true); } }}
          className={cn(
            'group flex min-h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-st-line-strong bg-st-fill px-3 text-left text-ui text-st-fg outline-none',
            'transition-[border-color,box-shadow] duration-150 hover:border-white/25 focus-visible:border-white/75 focus-visible:ring-[3px] focus-visible:ring-white/20 data-[state=open]:border-white/40',
            'disabled:cursor-not-allowed disabled:opacity-50 coarse:min-h-11',
            className,
          )}
        >
          <span className="min-w-0 truncate">{options[chosen]?.label ?? common.chooseOption}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-st-fg-3 transition-transform duration-150 group-data-[state=open]:rotate-180" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          // Only the frame of the list: the list itself has the name.
          role={undefined}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => { event.preventDefault(); list.current?.focus({ preventScroll: true }); }}
          onCloseAutoFocus={(event) => { event.preventDefault(); button.current?.focus({ preventScroll: true }); }}
          className="studio st-pop z-st-popover min-w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-1.5rem)] origin-[var(--radix-popover-content-transform-origin)] rounded-xl bg-st-overlay shadow-st-float outline-none"
        >
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={field['aria-label'] ?? labelOf(button.current)}
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            onKeyDown={onListKey}
            className="max-h-[min(18rem,var(--radix-popover-content-available-height))] overflow-y-auto overscroll-contain p-1 outline-none"
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={optionId(index)}
                data-index={index}
                role="option"
                aria-selected={index === chosen}
                aria-disabled={option.disabled || undefined}
                onClick={() => choose(option)}
                onPointerMove={() => { if (!option.disabled && index !== active) setActive(index); }}
                className={cn(
                  'flex min-h-8 cursor-default select-none items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-ui-sm text-st-fg coarse:min-h-11',
                  index === active && 'bg-st-fill-hover',
                  option.disabled && 'opacity-40',
                )}
              >
                <span className="truncate">{option.label}</span>
                <Check aria-hidden="true" className={cn('size-4 shrink-0', index !== chosen && 'opacity-0')} />
              </div>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
