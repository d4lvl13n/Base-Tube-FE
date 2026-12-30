import React, { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAllBusinessPasses, useBusinessCustomers } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { CustomerRow } from '../../../types/creatorBusiness';
import { Avatar, Button, EmptyState, InfoTip, Notice, Table, type TableColumn } from '../../ui';
import { hubError } from '../hubError';
import { PASSES_OPEN } from '../nav';
import { Amounts } from './Amounts';
import { BusinessPage } from './BusinessPage';
import { formatCount, formatMomentDate, holdingText, nextStep } from './businessFormat';
import { activeFilterCount, CUSTOMER_FILTER_KEYS, customerApiParams, PAGE_SIZES, parseCustomerState } from './businessUrlState';
import { CustomerFilters } from './CustomerFilters';
import { NextStep, NoPass } from './NextStepPanel';
import { Pager } from './Pager';
import { useBusinessScope } from './useBusinessScope';
import { useCustomerExport } from './useCustomerExport';

const words = hubBusiness.customers;

/** The column keys are the orders the API knows, so a header sorts by its own key. */
const COLUMNS: ReadonlyArray<TableColumn<CustomerRow>> = [
  {
    key: 'name',
    header: words.columns.name,
    cell: (row) => (
      <span className="flex items-center gap-3">
        <Avatar name={row.displayName} />
        <span className="min-w-0">
          <span className="block truncate">{row.displayName}</span>
          <span className="block truncate text-ui-sm font-normal text-st-fg-2">{row.email ?? words.noEmail[row.emailHidden ?? 'other']}</span>
        </span>
      </span>
    ),
  },
  {
    key: 'holds',
    header: words.columns.holds,
    from: 'md',
    cell: (row) => {
      const { main, note } = holdingText(row);
      return <><span className="block">{main}</span>{note && <span className="block text-ui-xs text-st-warning-fg">{note}</span>}</>;
    },
  },
  { key: 'total_paid', header: hubBusiness.earnings, align: 'end', sortable: true, cell: (row) => <Amounts lines={row.paidToYou} /> },
  { key: 'purchases', header: words.columns.purchases, align: 'end', from: 'lg', sortable: true, cell: (row) => formatCount(row.purchases) },
  { key: 'first_purchase', header: words.columns.first, align: 'end', from: 'xl', sortable: true, cell: (row) => formatMomentDate(row.firstPurchaseAt) },
  { key: 'last_purchase', header: words.columns.last, align: 'end', from: 'lg', sortable: true, cell: (row) => formatMomentDate(row.lastPurchaseAt) },
  { key: 'source', header: words.columns.source, from: 'xl', cell: (row) => row.firstSource.label },
];

/** Everyone who bought a pass, one row per person (one per purchase once they deleted their account). People who never paid are never listed. */
export default function CustomersPage() {
  const scope = useBusinessScope();
  const { pathname, search: address } = useLocation();
  const state = useMemo(() => parseCustomerState(scope.params), [scope.params]);
  const apiParams = useMemo(() => ({ ...scope.apiParams, ...customerApiParams(state) }), [scope.apiParams, state]);
  const customers = useBusinessCustomers(apiParams, { enabled: PASSES_OPEN });
  const passes = useAllBusinessPasses(scope.apiParams, { enabled: PASSES_OPEN });
  const file = useCustomerExport();
  const { data } = customers;
  const search = scope.linkSearch();
  const filtered = activeFilterCount(state) > 0 || state.search !== '';
  const hasPass = data?.scope.passCount !== 0;

  const currencies = useMemo(() => Array.from(new Set([
    ...(data?.items ?? []).flatMap((row) => row.paidToYou.map(({ currency }) => currency)),
    ...(passes.data?.items ?? []).flatMap((pass) => pass.totals.money.map(({ currency }) => currency)),
    ...(data?.sortCurrency ? [data.sortCurrency] : []),
  ])).sort(), [data, passes.data]);

  const clear = () => scope.update(Object.fromEntries(CUSTOMER_FILTER_KEYS.map((key) => [key, null])), { resetPage: true });
  const sortBy = (by: string) => scope.update({ sort: by, dir: state.sort === by && state.dir === 'desc' ? 'asc' : 'desc' }, { resetPage: true });

  return (
    <BusinessPage
      title={words.title}
      scope={scope}
      query={customers}
      what={words.failed}
      actions={hasPass && (
        <span className="flex items-center gap-2">
          <Button loading={file.isPending} disabled={!data?.pagination.total} onClick={() => file.mutate(apiParams)}>{words.export}</Button>
          <InfoTip label={words.aboutExport}>{words.exportInfo}</InfoTip>
        </span>
      )}
      tools={hasPass && (
        <>
          <CustomerFilters
            state={state}
            scope={scope}
            passes={passes.data?.items ?? []}
            currencies={currencies}
            sortCurrency={data?.sortCurrency ?? state.sortCurrency}
            onClear={clear}
          />
          {file.isError && <Notice tone="danger">{hubError(file.error, words.exportFailed)}</Notice>}
          {file.data?.truncated && <Notice tone="warning" title={words.exportCut(file.data.filename, file.data.rows, file.data.total)}>{words.exportCutFix(data?.exportRowCap ?? null)}</Notice>}
        </>
      )}
      skeleton={<Table label={words.list} columns={COLUMNS} rows={[]} rowKey={(row) => row.customerId} loading={8} />}
    >
      {({ items, pagination, scope: { passCount } }) => {
        if (passCount === 0) return <NoPass />;
        if (pagination.total === 0 && filtered) return <EmptyState title={words.nobodyMatches} action={<Button onClick={clear}>{words.clear}</Button>} />;
        if (pagination.total === 0) {
          return (
            <>
              <EmptyState title={words.nobodyYet} action={scope.period.preset !== 'all' && <Button onClick={() => scope.setPreset('all')}>{words.showAllTime}</Button>} />
              {passes.data && <NextStep step={nextStep(passes.data.items)} search={search} />}
            </>
          );
        }
        return (
          <>
            <Table
              label={words.list}
              columns={COLUMNS}
              rows={items}
              rowKey={(row) => row.customerId}
              to={(row) => `${pathname}/${encodeURIComponent(row.customerId)}${search}`}
              toState={{ back: `${pathname}${address}` }}
              sort={{ by: state.sort, direction: state.dir }}
              onSort={sortBy}
            />
            <Pager
              {...pagination}
              onPage={(page) => scope.update({ page: page > 1 ? page : null })}
              onPageSize={(size) => scope.update({ size: size === PAGE_SIZES[0] ? null : size }, { resetPage: true })}
            />
          </>
        );
      }}
    </BusinessPage>
  );
}
