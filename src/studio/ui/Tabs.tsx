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
  /** Over the bottom of the page, within a thumb's reach: for a page that is all pictures. */
  floating?: boolean;
  /** Floating only: what belongs to the open view, beside the tabs. */
  aside?: React.ReactNode;
  className?: string;
  /** On the tabs, or on the bar that floats. */
  listClassName?: string;
}

/** A bar over the bottom of the page, within a thumb's reach: what changes a page that is all pictures. */
export const FloatingBar = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('fixed bottom-[calc(1.25rem+var(--st-page-bottom,0px))] left-1/2 z-20 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-2 max-sm:flex-col-reverse', className)}>{children}</div>
);
/** A button or a list that stands in that bar. */
export const floatingItem = 'h-11 rounded-full border-0 bg-st-overlay px-4 shadow-st-float hover:bg-st-raised';

const Active = createContext<string>('');

/** Views of one thing, on one page. Arrow keys move between them. */
export function Tabs<T extends string>({ label, value, onChange, items, children, block = false, floating = false, aside, className, listClassName }: TabsProps<T>) {
  const { list, style } = useIndicator<HTMLDivElement>(value);
  // The tabs take the focus by script, which Chrome shows as a keyboard focus: no ring after a click.
  const [clicked, setClicked] = useState(false);
  const tabs = (
      <Primitive.List ref={list} aria-label={label} onPointerDownCapture={() => setClicked(true)} onKeyDownCapture={() => setClicked(false)} className={cn(clicked && '[&_[role=tab]]:!outline-none', 'st-scroll-x relative flex w-fit max-w-full gap-0.5 p-[3px]', floating ? 'rounded-full bg-st-overlay p-1 shadow-st-float' : 'rounded-lg bg-st-fill', block && 'w-full', !floating && listClassName)}>
        <span aria-hidden="true" style={style} className={cn('absolute left-0 top-0 bg-st-fill-active shadow-st-raised', floating ? 'rounded-full' : 'rounded-md')} />
        {items.map((item) => (
          <Primitive.Trigger key={item.value} value={item.value} data-active={item.value === value} className={cn(itemClass, block && 'min-w-0 flex-1 px-2', floating && 'h-9 rounded-full px-3 sm:px-4')}>
            {item.icon && <span aria-hidden="true" className="[&_svg]:size-4">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            <Count value={item.count} />
          </Primitive.Trigger>
        ))}
      </Primitive.List>
  );
  return (
    <Primitive.Root value={value} onValueChange={(next) => onChange(next as T)} className={className}>
      {floating ? <FloatingBar className={listClassName}>{tabs}{aside}</FloatingBar> : tabs}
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
