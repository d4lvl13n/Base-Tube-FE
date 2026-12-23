import React from 'react';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { Skeleton } from './feedback';

export interface TableColumn<T> {
  key: string;
  /** The column's name. */
  header: string;
  /** The name is read aloud but not drawn (a column of buttons). */
  hideHeader?: boolean;
  cell: (row: T) => React.ReactNode;
  /** `end` for numbers and amounts. */
  align?: 'start' | 'end';
  /** Drawn from this width up. What a phone needs has none. */
  from?: 'sm' | 'md' | 'lg' | 'xl';
  /** The header sorts by this column. */
  sortable?: boolean;
  className?: string;
}

export interface TableProps<T> {
  /** What the list is, read aloud. */
  label: string;
  /** The first column names the row; on a clickable row it holds the link. */
  columns: ReadonlyArray<TableColumn<T>>;
  rows: readonly T[];
  rowKey: (row: T) => string;
  /** The whole row opens this address. */
  to?: (row: T) => string;
  /** Handed to the page a row opens, for its way back to this very list. */
  toState?: unknown;
  /** The whole row opens something on this page. */
  onOpen?: (row: T) => void;
  /** The row whose details are open. */
  current?: (row: T) => boolean;
  sort?: { by: string; direction: 'asc' | 'desc' };
  onSort?: (by: string) => void;
  /** Number of rows to hold the place of while the first ones load. */
  loading?: number;
  className?: string;
}

const FROM = { sm: 'max-sm:hidden', md: 'max-md:hidden', lg: 'max-lg:hidden', xl: 'max-xl:hidden' };
const CONTROL = 'a, button, input, label, select, textarea, [role="menuitem"], [role="switch"], [role="checkbox"]';

/** Things of one kind, with the same facts about each. For one or two facts, use `LinkRow`. */
export function Table<T>({ label, columns, rows, rowKey, to, toState, onOpen, current, sort, onSort, loading = 0, className }: TableProps<T>) {
  const navigate = useNavigate();
  const opens = Boolean(to || onOpen);
  const cellClass = (column: TableColumn<T>, index: number) => cn(
    'px-3 py-2.5 align-middle first:rounded-l-lg last:rounded-r-lg',
    column.align === 'end' ? 'text-right tabular-nums' : 'text-left',
    index === 0 ? 'w-full max-w-0' : 'whitespace-nowrap',
    column.from && FROM[column.from],
    column.className,
  );

  const open = (row: T, event: React.MouseEvent) => {
    // The row's own link and buttons answer for themselves; so does a text being selected.
    if ((event.target as Element).closest(CONTROL) || window.getSelection()?.toString()) return;
    if (onOpen) return onOpen(row);
    if (!to) return;
    if (event.metaKey || event.ctrlKey) window.open(to(row), '_blank', 'noopener');
    else navigate(to(row), { state: toState });
  };

  return (
    <table aria-label={label} aria-busy={loading > 0 || undefined} className={cn('w-full border-separate border-spacing-0 text-ui', className)}>
      <thead>
        <tr className="text-ui-sm text-st-fg-2">
          {columns.map((column, index) => {
            const active = sort?.by === column.key;
            const name = column.hideHeader ? <span className="sr-only">{column.header}</span> : column.header;
            return (
              <th
                key={column.key}
                scope="col"
                aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                className={cn(cellClass(column, index), 'py-1.5 font-normal')}
              >
                {column.sortable && onSort ? (
                  <button type="button" onClick={() => onSort(column.key)} className={cn('-mx-1.5 inline-flex min-h-7 items-center gap-1 rounded-md px-1.5 transition-colors duration-150 hover:text-st-fg coarse:min-h-10', active && 'text-st-fg')}>
                    {name}
                    {/* The arrow's place is held, so the column never moves. */}
                    <span aria-hidden="true" className="size-3 [&_svg]:size-3">{active && (sort.direction === 'asc' ? <ArrowUp /> : <ArrowDown />)}</span>
                  </button>
                ) : name}
              </th>
            );
          })}
          {opens && <th scope="col" className="w-8 px-0"><span className="sr-only">{common.open}</span></th>}
        </tr>
      </thead>
      <tbody>
        {loading > 0
          ? Array.from({ length: loading }, (_, row) => (
            <tr key={row} aria-hidden="true">
              {columns.map((column, index) => (
                <td key={column.key} className={cn(cellClass(column, index), 'h-12')}>
                  <Skeleton className={cn('h-4', index === 0 ? 'w-2/5' : 'w-12', column.align === 'end' && 'ml-auto')} />
                </td>
              ))}
              {opens && <td />}
            </tr>
          ))
          : rows.map((row) => {
            const isCurrent = current?.(row) ?? false;
            const title = 'block w-full truncate rounded-sm text-left font-medium text-st-fg';
            return (
              <tr
                key={rowKey(row)}
                aria-current={isCurrent || undefined}
                onClick={opens ? (event) => open(row, event) : undefined}
                className={cn('text-st-fg-2 transition-colors duration-150', opens && 'cursor-pointer hover:bg-st-fill', isCurrent && 'bg-st-fill')}
              >
                {columns.map((column, index) => {
                  const content = column.cell(row);
                  const Cell = index === 0 ? 'th' : 'td';
                  return (
                    <Cell key={column.key} scope={index === 0 ? 'row' : undefined} className={cn(cellClass(column, index), 'h-12', index === 0 && 'font-normal')}>
                      {index !== 0 ? content
                        : to ? <Link to={to(row)} state={toState} onClick={onOpen ? () => onOpen(row) : undefined} className={title}>{content}</Link>
                        : onOpen ? <button type="button" onClick={() => onOpen(row)} className={title}>{content}</button>
                        : content}
                    </Cell>
                  );
                })}
                {opens && <td className="w-8 rounded-r-lg pr-3 align-middle"><ChevronRight aria-hidden="true" className="ml-auto size-4 text-st-fg-3" /></td>}
              </tr>
            );
          })}
      </tbody>
    </table>
  );
}
