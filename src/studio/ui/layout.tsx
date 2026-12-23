import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

export interface PageHeaderProps {
  title: React.ReactNode;
  actions?: React.ReactNode;
  /** The section's tabs, under the title. */
  tabs?: React.ReactNode;
  className?: string;
}

/** The top of every page: its name, its tabs, its actions. No sentence: the page explains itself. */
export function PageHeader({ title, actions, tabs, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-6 space-y-5', className)}>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="min-w-0 text-display font-semibold text-st-fg">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {tabs}
    </header>
  );
}

/** The width and margins of a page. `wide` for grids, `narrow` for forms and settings. */
export function Page({ width = 'wide', className, children }: { width?: 'narrow' | 'medium' | 'wide' | 'full'; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('mx-auto w-full', { narrow: 'max-w-2xl', medium: 'max-w-4xl', wide: 'max-w-[84rem]', full: '' }[width], className)}>
      {children}
    </div>
  );
}

/** A group of content on its own surface: no border, and never one inside another. */
export function Panel({ title, actions, className, bodyClassName, children, ...rest }: Omit<React.HTMLAttributes<HTMLElement>, 'title'> & { title?: React.ReactNode; actions?: React.ReactNode; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-2xl bg-st-raised', className)} {...rest}>
      {(title || actions) && (
        <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 pt-5">
          {title && <h2 className="min-w-0 text-title font-semibold text-st-fg">{title}</h2>}
          {actions}
        </header>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Label and value, one per line. */
export function Rows({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn('divide-y divide-st-line', className)}>{children}</dl>;
}
export function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3 text-ui-sm first:pt-0 last:pb-0">
      <dt className="text-st-fg-2">{label}</dt>
      <dd className="min-w-0 text-right font-medium tabular-nums text-st-fg">{children}</dd>
    </div>
  );
}

/** One line of a list that opens something: all of it is the link, and a chevron says so. */
export function LinkRow({ to, onClick, leading, title, detail, trailing, current, className }: { to?: string; onClick?: () => void; leading?: React.ReactNode; title: React.ReactNode; /** A second, quieter line under the title. */ detail?: React.ReactNode; trailing?: React.ReactNode; current?: boolean; className?: string }) {
  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium text-st-fg">{title}</span>
        {detail && <span className="mt-0.5 flex gap-3 text-ui-sm tabular-nums text-st-fg-2">{detail}</span>}
      </span>
      {trailing && <span className="shrink-0 text-ui-sm tabular-nums text-st-fg-2">{trailing}</span>}
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
    </>
  );
  const frame = cn('flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-ui transition-colors duration-150 hover:bg-st-fill', current && 'bg-st-fill', className);
  return to
    ? <Link to={to} onClick={onClick} aria-current={current || undefined} className={frame}>{content}</Link>
    : <button type="button" onClick={onClick} className={frame}>{content}</button>;
}
