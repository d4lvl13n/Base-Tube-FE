import React, { useState } from 'react';
import type { PassRow } from '../../../types/creatorBusiness';
import type { Pass } from '../../../types/pass';
import { common } from '../../copy/common';
import { hubPasses } from '../../copy/hubPasses';
import { Button, Skeleton, Table, Thumb, type TableColumn } from '../../ui';
import { Amounts } from '../business/Amounts';
import type { SaleState } from '../business/businessFormat';
import { SaleBadge } from '../business/shared';
import { passImage } from '../../pass';
import { isPublished, passHref, passPriceText, soldCount, soldText } from './passHelpers';
import { PassMenu } from './PassMenu';
import { passState } from './passState';

const words = hubPasses.list;
const SCREENFUL = 20;

/** What each pass earned: not asked where passes are closed, on its way, missing, or here. */
export type PassFigures = 'none' | 'loading' | 'failed' | ReadonlyMap<string, PassRow>;

interface Row { pass: Pass; figures?: PassRow; state: SaleState }

function Earnings({ row: { pass, figures }, loading }: { row: Row; loading: boolean }) {
  if (!isPublished(pass)) return null;
  if (figures) return <Amounts lines={figures.totals.money} />;
  return loading ? <Skeleton className="ml-auto h-4 w-16" /> : <span className="text-st-fg-3">{common.notLoaded}</span>;
}

export interface PassTableProps {
  passes: readonly Pass[];
  figures: PassFigures;
  /** Kept in the address of the pass that is opened. */
  search: string;
  sort: { by: string; direction: 'asc' | 'desc' };
  onSort: (by: string) => void;
  loading: boolean;
}

/** The creator's passes. What they sold and earned is counted since each one went on sale. */
export function PassTable({ passes, figures, search, sort, onSort, loading }: PassTableProps) {
  const [all, setAll] = useState(false);
  const known = typeof figures === 'object' ? figures : undefined;
  const rows = (all ? passes : passes.slice(0, SCREENFUL)).map((pass): Row => {
    const own = known?.get(pass.id);
    return { pass, figures: own, state: passState(pass, own) };
  });

  const earnings: TableColumn<Row> = {
    key: 'earnings', header: words.earnings, align: 'end', from: 'sm',
    cell: (row) => <Earnings row={row} loading={figures === 'loading'} />,
  };
  const columns: TableColumn<Row>[] = [
    {
      key: 'name', header: words.pass, sortable: true,
      cell: ({ pass, state, figures: own }) => (
        <span className="flex items-center gap-3">
          <Thumb src={passImage(pass)} alt="" className="w-16 shrink-0" />
          <span className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
            <span className="max-w-full truncate">{pass.title || hubPasses.untitled}</span>
            {/* Sales switched off everywhere: said once, above the list. */}
            <span className="flex items-center gap-2.5">
              {own?.status !== 'sales_off' && <SaleBadge state={state} />}
              {/* The column says it from a tablet up. */}
              {isPublished(pass) && <span className="text-ui-xs tabular-nums text-st-fg-2 sm:hidden">{pass.supply_cap ? hubPasses.soldOfLong(soldCount(pass), pass.supply_cap) : hubPasses.sold(soldCount(pass))}</span>}
            </span>
          </span>
        </span>
      ),
    },
    { key: 'price', header: words.price, align: 'end', from: 'md', cell: ({ pass, figures: own }) => passPriceText(pass, own?.price) },
    { key: 'sold', header: words.sold, align: 'end', from: 'sm', sortable: true, cell: ({ pass }) => soldText(soldCount(pass), pass.supply_cap) },
    ...(figures === 'none' ? [] : [earnings]),
    {
      key: 'actions', header: words.actions, hideHeader: true, align: 'end', className: 'px-0',
      cell: ({ pass, state, figures: own }) => <PassMenu pass={pass} state={state} subject={own} />,
    },
  ];

  return (
    <>
      <Table
        label={words.label}
        columns={columns}
        rows={rows}
        rowKey={({ pass }) => pass.id}
        to={({ pass }) => (isPublished(pass) ? `${passHref(pass)}${search}` : passHref(pass))}
        sort={sort}
        onSort={onSort}
        loading={loading ? 5 : 0}
      />
      {!loading && rows.length < passes.length && <Button variant="ghost" className="mt-3" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </>
  );
}
