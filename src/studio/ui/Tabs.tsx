import React, { createContext, useContext, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Primitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/utils';
import { useIndicator } from './useIndicator';

export interface TabItem<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
}

const itemClass =
  'relative flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-ui-sm font-medium text-st-fg-2 ' +
  'transition-colors duration-150 hover:text-st-fg data-[active=true]:text-st-fg coarse:h-10';

const Count = ({ value }: { value?: number }) =>
  value === undefined ? null : <span className="text-ui-xs tabular-nums text-st-fg-3">{value}</span>;

export interface TabsProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: ReadonlyArray<TabItem<T>>;
  /** The panels, as `TabPanel`. */
  children?: React.ReactNode;
  block?: boolean;
  className?: string;
  listClassName?: string;
}

const Active = createContext<string>('');

/** Views of one thing, on one page. Arrow keys move between them. */
export function Tabs<T extends string>({ label, value, onChange, items, children, block = false, className, listClassName }: TabsProps<T>) {
  const { list, style } = useIndicator<HTMLDivElement>(value);
  // The tabs take the focus by script, which Chrome shows as a keyboard focus: no ring after a click.
  const [clicked, setClicked] = useState(false);
  return (
    <Primitive.Root value={value} onValueChange={(next) => onChange(next as T)} className={className}>
      <Primitive.List ref={list} aria-label={label} onPointerDownCapture={() => setClicked(true)} onKeyDownCapture={() => setClicked(false)} className={cn(clicked && '[&_[role=tab]]:!outline-none', 'st-scroll-x relative flex w-fit max-w-full gap-0.5 rounded-lg bg-st-fill p-[3px]', block && 'w-full', listClassName)}>
        <span aria-hidden="true" style={style} className="absolute left-0 top-0 rounded-md bg-st-fill-active shadow-st-raised" />
        {items.map((item) => (
          <Primitive.Trigger key={item.value} value={item.value} data-active={item.value === value} className={cn(itemClass, block && 'min-w-0 flex-1 px-2')}>
            {item.icon && <span aria-hidden="true" className="[&_svg]:size-4">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            <Count value={item.count} />
          </Primitive.Trigger>
        ))}
      </Primitive.List>
      <Active.Provider value={value}>{children}</Active.Provider>
    </Primitive.Root>
  );
}

/** `keep` leaves the panel in the page while hidden, so nothing typed in it is lost. */
export function TabPanel({ value, keep = false, className, children }: { value: string; keep?: boolean; className?: string; children: React.ReactNode }) {
  const active = useContext(Active) === value;
  return (
    <Primitive.Content value={value} forceMount={keep || undefined} {...(keep ? { hidden: !active } : {})} className={cn('outline-none data-[state=inactive]:hidden', className)}>
      {children}
    </Primitive.Content>
  );
}

export interface LinkTab {
  to: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
  /** Also active on addresses under this one. */
  nested?: boolean;
}

/** The pages of one section: each tab is a link with its own address. */
export function LinkTabs({ label, items, className }: { label: string; items: ReadonlyArray<LinkTab>; className?: string }) {
  const { pathname } = useLocation();
  const here = pathname.replace(/\/$/, '');
  const { list, style } = useIndicator<HTMLElement>(here);
  return (
    <nav ref={list} aria-label={label} className={cn('st-scroll-x relative flex w-fit max-w-full gap-0.5 rounded-lg bg-st-fill p-[3px]', className)}>
      <span aria-hidden="true" style={style} className="absolute left-0 top-0 rounded-md bg-st-fill-active shadow-st-raised" />
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={!item.nested}
          data-active={here === item.to || Boolean(item.nested && here.startsWith(`${item.to}/`))}
          className={itemClass}
        >
          {item.icon && <span aria-hidden="true" className="[&_svg]:size-4">{item.icon}</span>}
          {item.label}
          <Count value={item.count} />
        </NavLink>
      ))}
    </nav>
  );
}
