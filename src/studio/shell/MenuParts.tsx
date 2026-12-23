import React from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { PanelLeft } from 'lucide-react';
import { shell } from '../copy/shell';
import { cn, IconButton, Tooltip } from '../ui';
import { commandKey } from './keys';

/** One line of a menu. */
export const menuRow = 'group relative flex h-8 items-center gap-2.5 rounded-lg text-ui-sm font-medium transition-colors duration-150 coarse:h-11';

export interface BrandProps {
  /** The first page of this part of Base.Tube, and its name read aloud. */
  to: string;
  label: string;
  /** "Studio", "Creator Hub". */
  area: string;
  iconOnly?: boolean;
  className?: string;
}

/** The logo and the part of Base.Tube this is. */
export function Brand({ to, label, area, iconOnly = false, className }: BrandProps) {
  return (
    <Link to={to} aria-label={label} className={cn('flex items-center gap-2 rounded-md', className)}>
      <img src="/assets/basetubelogo.png" alt="" width={22} height={22} className="size-[1.375rem]" />
      {!iconOnly && <span className="truncate text-ui font-semibold tracking-tight">{shell.brand} <span className="font-normal text-st-fg-2">{area}</span></span>}
    </Link>
  );
}

/** The column beside the page: the brand and the button that folds it, then what it is given. */
export function MenuFrame({ brand, rail, onToggle, children }: { brand: BrandProps; rail: boolean; onToggle?: () => void; children: React.ReactNode }) {
  return (
    <aside className={cn('fixed inset-y-0 left-0 z-20 flex flex-col bg-st-shell text-st-fg', rail ? 'w-[var(--st-rail)] items-center px-2' : 'w-[var(--st-sidebar)] px-2.5')}>
      <div className={cn('flex h-14 shrink-0 items-center', rail ? 'justify-center' : 'w-full justify-between pl-1.5')}>
        {!rail && <Brand {...brand} />}
        {onToggle ? (
          <IconButton size="sm" label={rail ? shell.expand : shell.collapse} keys={`${commandKey} B`} side="right" onClick={onToggle}><PanelLeft aria-hidden="true" /></IconButton>
        ) : rail && <Brand {...brand} iconOnly />}
      </div>
      {children}
    </aside>
  );
}

export interface MenuEntryProps {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  rail?: boolean;
  /** Read aloud in place of the label. */
  name?: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
}

/** A place in the menu; its name is a tooltip when only the icon shows. */
export function MenuEntry({ to, label, icon: Icon, active, rail = false, name, trailing, onClick }: MenuEntryProps) {
  const link = (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={name ?? (rail ? label : undefined)}
      className={cn(menuRow, rail ? 'size-9 justify-center coarse:size-11' : 'px-2.5', active ? 'bg-st-fill-hover text-st-fg' : 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg')}
    >
      <Icon aria-hidden="true" className={cn('size-4 shrink-0', active ? 'text-st-fg' : 'text-st-fg-3 group-hover:text-st-fg-2')} />
      {!rail && <span className="flex-1">{label}</span>}
      {!rail && trailing}
    </Link>
  );
  return rail ? <Tooltip label={label} side="right">{link}</Tooltip> : link;
}

const tab = 'flex h-[var(--st-tabbar)] flex-col items-center justify-center gap-1 text-ui-xs font-medium transition-colors duration-150 active:bg-st-fill';

/** Phone: one place in the bar under the page. */
export function TabEntry({ to, label, icon: Icon, active }: Pick<MenuEntryProps, 'to' | 'label' | 'icon' | 'active'>) {
  return (
    <Link to={to} aria-current={active ? 'page' : undefined} className={cn(tab, active ? 'text-st-fg' : 'text-st-fg-3')}>
      <Icon aria-hidden="true" className="size-5" />
      {label}
    </Link>
  );
}

/** Phone: a button in the same bar. */
export const TabButton = React.forwardRef<HTMLButtonElement, { label: string; icon: LucideIcon; active: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>>(function TabButton({ label, icon: Icon, active, ...rest }, ref) {
  return (
    <button ref={ref} type="button" className={cn(tab, active ? 'text-st-fg' : 'text-st-fg-3')} {...rest}>
      <Icon aria-hidden="true" className="size-5" />
      {label}
    </button>
  );
});

/** Phone: the bar at the bottom, four places under the thumb. */
export const TabBar = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-st-nav grid grid-cols-4 border-t border-st-line bg-st-shell pb-[env(safe-area-inset-bottom)]">{children}</nav>
);

/** Phone: the bar at the top. */
export const TopBar = ({ children }: { children: React.ReactNode }) => (
  <header className="sticky top-0 z-st-nav flex h-[calc(var(--st-topbar)+env(safe-area-inset-top))] items-center gap-1 bg-st-shell px-3 pt-[env(safe-area-inset-top)]">{children}</header>
);
