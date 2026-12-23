import React from 'react';
import { useAllBusinessPasses, useBusinessSources } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PassRow, SourceRow } from '../../../types/creatorBusiness';
import { ButtonLink, LoadError, Panel, Table, type TableColumn } from '../../ui';
import { Amounts } from './Amounts';
import { formatCount } from './businessFormat';
import type { BusinessScope } from './useBusinessScope';

const words = hubBusiness.overview;
const ROWS = 5;

interface TopListProps<T> {
  title: string;
  /** The page with all of them. */
  all: { to: string; label: string };
  query: { data: unknown; isError: boolean; isFetching: boolean; refetch: () => unknown };
  failed: string;
  rows: readonly T[];
  empty: React.ReactNode;
  columns: ReadonlyArray<TableColumn<T>>;
  rowKey: (row: T) => string;
  to: (row: T) => string;
}

function TopList<T>({ title, all, query, failed, rows, empty, columns, rowKey, to }: TopListProps<T>) {
  return (
    <Panel title={title} actions={<ButtonLink to={all.to} variant="ghost" size="sm">{all.label}</ButtonLink>} bodyClassName="px-2 pb-2 pt-3">
      {query.isError && !query.data ? <LoadError className="mx-3 mb-3" retrying={query.isFetching} onRetry={() => void query.refetch()}>{failed}</LoadError>
        : query.data && !rows.length ? <div className="px-3 pb-3 text-ui-sm text-st-fg-2">{empty}</div>
        : <Table label={title} columns={columns} rows={rows} rowKey={rowKey} to={to} loading={query.data ? 0 : 3} />}
    </Panel>
  );
}

const PASS_COLUMNS: ReadonlyArray<TableColumn<PassRow>> = [
  { key: 'pass', header: words.pass, cell: (row) => row.title || hubBusiness.untitledPass },
  { key: 'purchases', header: words.purchases, align: 'end', from: 'sm', cell: (row) => formatCount(row.totals.purchases) },
  { key: 'earnings', header: hubBusiness.earnings, align: 'end', cell: (row) => <Amounts lines={row.totals.money} /> },
];

/** The passes most bought in the period. */
export function TopPasses({ scope, query }: { scope: BusinessScope; query: ReturnType<typeof useAllBusinessPasses> }) {
  const search = scope.linkSearch();
  const rows = (query.data?.items ?? [])
    .filter((row) => row.totals.purchases > 0)
    .sort((a, b) => b.totals.purchases - a.totals.purchases || b.totals.buyers - a.totals.buyers)
    .slice(0, ROWS);
  return (
    <TopList
      title={words.topPasses}
      all={{ to: `/creator-hub/business/passes${search}`, label: words.allPasses }}
      query={query}
      failed={words.passesFailed}
      rows={rows}
      empty={words.noPassSold}
      columns={PASS_COLUMNS}
      rowKey={(row) => row.passId}
      to={(row) => `/creator-hub/passes/${encodeURIComponent(row.passId)}${search}`}
    />
  );
}

const SOURCE_COLUMNS: ReadonlyArray<TableColumn<SourceRow>> = [
  { key: 'source', header: words.source, cell: (row) => row.label },
  { key: 'purchases', header: words.purchases, align: 'end', from: 'sm', cell: (row) => formatCount(row.paidPurchases) },
  { key: 'earnings', header: hubBusiness.earnings, align: 'end', cell: (row) => <Amounts lines={row.money} /> },
];

/** The places that brought the most purchases in the period. A row opens its campaigns. */
export function TopSources({ scope }: { scope: BusinessScope }) {
  const query = useBusinessSources(scope.apiParams);
  const page = '/creator-hub/business/sources';
  return (
    <TopList
      title={words.topSources}
      all={{ to: `${page}${scope.linkSearch()}`, label: words.allSources }}
      query={query}
      failed={words.sourcesFailed}
      rows={(query.data?.sources ?? []).filter((row) => row.paidPurchases > 0).slice(0, ROWS)}
      empty={<div className="flex flex-wrap items-center justify-between gap-3"><p>{words.noSource}</p><ButtonLink size="sm" to={`${page}${scope.linkSearch()}#tag-links`}>{hubBusiness.next.tagLinks}</ButtonLink></div>}
      columns={SOURCE_COLUMNS}
      rowKey={(row) => row.key}
      to={(row) => `${page}${scope.linkSearch({ open: row.key })}`}
    />
  );
}
