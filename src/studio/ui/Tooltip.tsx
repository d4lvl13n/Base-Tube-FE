import React, { createContext, useContext } from 'react';
import * as Primitive from '@radix-ui/react-tooltip';
import { Kbd } from './Kbd';

const Inside = createContext(false);

/** Shared by the whole frame: the first tooltip waits, its neighbours open at once. */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <Primitive.Provider delayDuration={450} skipDelayDuration={250}>
      <Inside.Provider value={true}>{children}</Inside.Provider>
    </Primitive.Provider>
  );
}

export interface TooltipProps {
  label: React.ReactNode;
  /** The keys that do the same thing, e.g. "⌘ K". */
  keys?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: React.ReactElement;
}

/** Names an icon or explains a control. Never holds what a person needs to finish a task. */
export function Tooltip({ label, keys, side = 'top', children }: TooltipProps) {
  const inside = useContext(Inside);
  const tip = (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className="studio st-pop z-st-popover flex max-w-64 origin-[var(--radix-tooltip-content-transform-origin)] items-center gap-2 rounded-md bg-st-fg px-2 py-1 text-ui-xs font-medium text-st-shell shadow-st-float"
        >
          {label}
          {keys && <Kbd tone="inverse">{keys}</Kbd>}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
  return inside ? tip : <TooltipProvider>{tip}</TooltipProvider>;
}
