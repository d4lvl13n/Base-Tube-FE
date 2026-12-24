import React from 'react';
import * as Primitive from '@radix-ui/react-popover';
import { X } from 'lucide-react';
import { tips } from '../copy/tips';

export interface TipBubbleProps {
  open: boolean;
  /** Closed by hand: its button, or `Escape`. */
  onClose: () => void;
  /** The person pressed something else: they may not have read it. */
  onAway: () => void;
  /** What the arrow points at. */
  anchor: React.MutableRefObject<HTMLElement | null>;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: React.ReactNode;
}

/** A tooltip that stays until it is read. It never takes the focus, and a dialog covers it. */
export function TipBubble({ open, onClose, onAway, anchor, side = 'bottom', children }: TipBubbleProps) {
  return (
    <Primitive.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Primitive.Anchor virtualRef={anchor as React.RefObject<HTMLElement>} />
      <Primitive.Portal>
        <Primitive.Content
          role="status"
          side={side}
          sideOffset={6}
          collisionPadding={12}
          hideWhenDetached
          onOpenAutoFocus={(event) => event.preventDefault()}
          // The focus goes back only when it was in here.
          onCloseAutoFocus={(event) => { if (document.activeElement !== document.body) event.preventDefault(); }}
          onPointerDownOutside={(event) => { event.preventDefault(); onAway(); }}
          // Writing in a field, or a key press that moves the focus, is not a wish to close it.
          onFocusOutside={(event) => event.preventDefault()}
          className="studio st-pop z-st-nav flex w-72 max-w-[calc(100vw-1.5rem)] origin-[var(--radix-popover-content-transform-origin)] items-start gap-2 rounded-xl bg-st-fg py-2.5 pl-3.5 pr-2 text-ui-sm font-medium text-st-shell shadow-st-float outline-none"
        >
          <p className="min-w-0 flex-1 py-0.5">{children}</p>
          <Primitive.Close aria-label={tips.close} className="relative grid size-6 shrink-0 place-items-center rounded-md text-st-shell/60 transition-colors duration-150 before:absolute before:-inset-1 before:content-[''] hover:text-st-shell coarse:before:-inset-2.5">
            <X aria-hidden="true" className="size-4" />
          </Primitive.Close>
          <Primitive.Arrow width={12} height={6} className="fill-st-fg" />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
