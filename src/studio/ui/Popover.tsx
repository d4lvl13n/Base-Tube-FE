import React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as MenuPrimitive from '@radix-ui/react-dropdown-menu';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Kbd } from './Kbd';

const surface = 'studio st-pop z-st-popover rounded-xl bg-st-overlay shadow-st-float outline-none';

export interface PopoverProps {
  trigger: React.ReactElement;
  /** What the panel is about, read aloud. */
  label: string;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

/** A small panel tied to its button: a few settings, a short explanation. */
export function Popover({ trigger, label, children, open, onOpenChange, side = 'bottom', align = 'start', className }: PopoverProps) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={label}
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className={cn(surface, 'max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1.5rem)] origin-[var(--radix-popover-content-transform-origin)] overflow-y-auto p-4', className)}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export interface MenuProps {
  trigger: React.ReactElement;
  label: string;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

/** A list of actions behind one button. Fill it with `MenuItem`, `MenuLink`, `MenuSeparator`. */
export function Menu({ trigger, label, children, open, onOpenChange, side = 'bottom', align = 'end', className }: MenuProps) {
  return (
    <MenuPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          aria-label={label}
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(surface, 'max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-52 origin-[var(--radix-dropdown-menu-content-transform-origin)] overflow-y-auto p-1', className)}
        >
          {children}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

const itemClass =
  'flex h-8 w-full cursor-default select-none items-center gap-2.5 rounded-lg px-2.5 text-ui-sm text-st-fg outline-none ' +
  'data-[highlighted]:bg-st-fill-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-45 coarse:h-11 ' +
  '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-st-fg-3';

interface ItemProps {
  icon?: React.ReactNode;
  keys?: string;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  children: React.ReactNode;
}

const danger = 'text-st-danger-fg data-[highlighted]:bg-st-danger/15 [&_svg]:text-st-danger-fg';

export function MenuItem({ icon, keys, disabled, tone = 'default', onSelect, children }: ItemProps & { onSelect: () => void }) {
  return (
    <MenuPrimitive.Item disabled={disabled} onSelect={onSelect} className={cn(itemClass, tone === 'danger' && danger)}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {keys && <Kbd>{keys}</Kbd>}
    </MenuPrimitive.Item>
  );
}

export function MenuLink({ to, icon, keys, disabled, tone = 'default', children }: ItemProps & { to: string }) {
  return (
    <MenuPrimitive.Item asChild disabled={disabled}>
      <Link to={to} className={cn(itemClass, tone === 'danger' && danger)}>
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {keys && <Kbd>{keys}</Kbd>}
      </Link>
    </MenuPrimitive.Item>
  );
}

/** One choice of several, with a check on the current one. */
export function MenuChoices<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: ReadonlyArray<{ value: T; label: React.ReactNode }> }) {
  return (
    <MenuPrimitive.RadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
      {options.map((option) => (
        <MenuPrimitive.RadioItem key={option.value} value={option.value} className={itemClass}>
          <span className="min-w-0 flex-1 truncate">{option.label}</span>
          <MenuPrimitive.ItemIndicator><Check aria-hidden="true" /></MenuPrimitive.ItemIndicator>
        </MenuPrimitive.RadioItem>
      ))}
    </MenuPrimitive.RadioGroup>
  );
}

export const MenuLabel = ({ children }: { children: React.ReactNode }) => (
  <MenuPrimitive.Label className="px-2.5 pb-1 pt-2 text-ui-xs text-st-fg-3">{children}</MenuPrimitive.Label>
);
export const MenuSeparator = () => <MenuPrimitive.Separator className="-mx-1 my-1 h-px bg-st-line" />;
