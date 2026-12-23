import React, { useRef } from 'react';
import * as Primitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { IconButton } from './IconButton';

const scrim = 'st-scrim fixed inset-0 z-st-overlay bg-black/60';

interface OverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /** Only what a person must know before deciding. Most dialogs need none. */
  description?: React.ReactNode;
  /** The title is read aloud but not drawn. */
  hideTitle?: boolean;
  /** Buttons, right-aligned; stacked on a phone. */
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Focus this first instead of the first control. */
  initialFocus?: React.RefObject<HTMLElement>;
  /** Work is running: Escape and a click outside do nothing. */
  locked?: boolean;
}

function Frame({ title, description, hideTitle, footer, children, bodyClassName, locked }: Omit<OverlayProps, 'open' | 'onOpenChange' | 'className' | 'initialFocus'>) {
  return (
    <>
      <header className={cn('flex shrink-0 items-start gap-4 px-5 pb-4 pt-4', hideTitle && 'sr-only')}>
        <div className="min-w-0 flex-1 pt-1">
          <Primitive.Title className="text-title font-semibold text-st-fg">{title}</Primitive.Title>
          {description && <Primitive.Description className="mt-1 text-ui-sm text-st-fg-2">{description}</Primitive.Description>}
        </div>
        {!hideTitle && (
          <Primitive.Close asChild disabled={locked}>
            <IconButton label={common.close} size="sm" tooltip={false} className="-mr-1.5"><X aria-hidden="true" /></IconButton>
          </Primitive.Close>
        )}
      </header>
      <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5', bodyClassName)}>{children}</div>
      {footer && (
        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-st-line px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end">
          {footer}
        </footer>
      )}
    </>
  );
}

const guard = (locked?: boolean) => ({
  onEscapeKeyDown: (event: Event) => { if (locked) event.preventDefault(); },
  // A click on a toast must not close the dialog under it.
  onInteractOutside: (event: Event) => {
    const target = (event as CustomEvent<{ originalEvent?: Event }>).detail?.originalEvent?.target as HTMLElement | null;
    if (locked || target?.closest?.('[data-sonner-toaster]')) event.preventDefault();
  },
});

/** Marks what stops the page: nothing else may open over it. */
const LAYER = { 'data-layer': 'dialog' };
export const isDialogOpen = () => document.querySelector('[data-layer="dialog"][data-state="open"]') !== null;

/** What opened a panel: a menu is gone by then, so its button stands for it. */
function openerOf(element: Element | null): HTMLElement | null {
  const button = element?.closest('[role="menu"]')?.getAttribute('aria-labelledby');
  return (button ? document.getElementById(button) : element) as HTMLElement | null;
}

/** Focus goes in with the panel and comes back to what opened it. */
export function useFocusReturn(initialFocus?: React.RefObject<HTMLElement>) {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      opener.current = openerOf(document.activeElement);
      if (initialFocus?.current) { event.preventDefault(); initialFocus.current.focus(); }
    },
    onCloseAutoFocus: (event: Event) => {
      const now = document.activeElement;
      // What closed the panel already sent the focus somewhere useful.
      if (now && now !== document.body && !(event.target as HTMLElement | null)?.contains(now)) { event.preventDefault(); return; }
      if (!opener.current?.isConnected || opener.current === document.body) return;
      event.preventDefault();
      opener.current.focus({ preventScroll: true });
    },
  };
}

export interface DialogProps extends OverlayProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-5xl' };

/** Stops the page for one decision or one short task. On a phone it rises from the bottom. */
export function Dialog({ open, onOpenChange, size = 'md', className, initialFocus, locked, ...frame }: DialogProps) {
  const focus = useFocusReturn(initialFocus);
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className={cn(scrim, 'grid place-items-end overflow-y-auto sm:place-items-center sm:p-6')}>
          <Primitive.Content
            {...LAYER}
            {...guard(locked)}
            {...(frame.description ? {} : { 'aria-describedby': undefined })}
            {...focus}
            className={cn(
              'studio st-dialog relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-st-overlay shadow-st-float outline-none sm:max-h-[85dvh] sm:rounded-2xl',
              SIZES[size],
              className,
            )}
          >
            <Frame locked={locked} {...frame} />
          </Primitive.Content>
        </Primitive.Overlay>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

export interface SheetProps extends OverlayProps {
  size?: 'md' | 'lg' | 'xl';
}

const SHEETS = { md: 'sm:max-w-md', lg: 'sm:max-w-2xl', xl: 'sm:max-w-5xl' };

/** A panel beside the page, for browsing or details. On a phone it rises from the bottom. */
export function Sheet({ open, onOpenChange, size = 'md', className, initialFocus, locked, ...frame }: SheetProps) {
  const focus = useFocusReturn(initialFocus);
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className={scrim} />
        <Primitive.Content
          {...LAYER}
          {...guard(locked)}
          {...(frame.description ? {} : { 'aria-describedby': undefined })}
          {...focus}
          className={cn(
            'studio st-panel fixed inset-x-0 bottom-0 z-st-overlay flex h-[92dvh] flex-col overflow-hidden rounded-t-2xl bg-st-overlay shadow-st-float outline-none',
            'sm:inset-y-2 sm:left-auto sm:right-2 sm:h-auto sm:w-[calc(100%-1rem)] sm:rounded-2xl',
            SHEETS[size],
            className,
          )}
        >
          <Frame locked={locked} {...frame} />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

/** Closes the dialog or sheet it stands in. */
export const DialogClose = Primitive.Close;
