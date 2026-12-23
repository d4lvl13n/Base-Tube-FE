import React, { useMemo } from 'react';
import { useAllBusinessPasses } from '../../../hooks/useCreatorBusiness';
import { useCreatorPasses } from '../../../hooks/usePass';
import { common } from '../../copy/common';
import { hubPasses } from '../../copy/hubPasses';
import { PageArea } from '../../shell/AppFrame';
import { Button, ButtonLink, cn, EmptyState, LoadError, Page, PageHeader, SearchInput, Segmented } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { ChannelFilter, SalesOffNotice, ScopedError, StaleNotice } from '../business/shared';
import { StripeAccount } from '../business/StripeAccount';
import { useBusinessScope } from '../business/useBusinessScope';
import { PASSES_OPEN } from '../nav';
import { DIRECTIONS, FILTERS, SORTS, viewPasses } from './passList';
import { PassTable, type PassFigures } from './PassTable';

const words = hubPasses.list;

const CreatePass = () => <ButtonLink variant="primary" to="/creator-hub/create-content-pass">{hubPasses.create}</ButtonLink>;

/** Every pass of the account. The filter, the search, the order and the channel live in the address. */
export default function PassesPage() {
  const scope = useBusinessScope();
  const { channelId } = scope.scope;
  const [filter, setFilter] = useUrlState('filter', 'all', FILTERS);
  const [search, setSearch] = useUrlState<string>('q', '');
  const [sort, setSort] = useUrlState('sort', 'newest', SORTS);
  const [direction, setDirection] = useUrlState('dir', 'desc', DIRECTIONS);

  const passes = useCreatorPasses();
  const allTime = useMemo(() => ({ range: 'all' as const, channelId: channelId ?? undefined }), [channelId]);
  const sales = useAllBusinessPasses(allTime, { enabled: PASSES_OPEN });
  const rows = useMemo(() => sales.data && new Map(sales.data.items.map((row) => [row.passId, row])), [sales.data]);
  const figures: PassFigures = !PASSES_OPEN ? 'none' : rows ?? (sales.isError ? 'failed' : 'loading');

  // A pass does not say its channel: only the figures know which passes are the channel's.
  const byChannel = PASSES_OPEN && channelId !== null;
  const own = byChannel ? passes.data?.filter((pass) => rows?.has(pass.id)) : passes.data;
  const shown = viewPasses(own ?? [], { filter, search, sort, direction });
  const loading = passes.isPending || (byChannel && figures === 'loading');
  const narrowed = filter !== 'all' || search !== '';
  const none = passes.data?.length === 0;

  // A third click on a column goes back to the newest first.
  const sortBy = (by: string) => {
    const first = by === 'name' ? 'asc' : 'desc';
    if (by === sort && direction !== first) return setSort('newest');
    setSort(by as typeof sort);
    setDirection(by !== sort ? first : first === 'asc' ? 'desc' : 'asc');
  };

  const list = () => {
    if (passes.isError && !passes.data) return <LoadError retrying={passes.isFetching} onRetry={() => void passes.refetch()}>{words.failed}</LoadError>;
    if (byChannel && figures === 'failed') return <ScopedError error={sales.error} retrying={sales.isFetching} onRetry={() => void sales.refetch()} scope={scope} what={words.what} />;
    if (none) return <EmptyState title={PASSES_OPEN ? words.empty : hubPasses.notOpen} action={PASSES_OPEN && <CreatePass />} />;
    if (!loading && !own?.length) return <EmptyState title={words.emptyChannel} action={<Button onClick={() => scope.setChannel(null)}>{words.showAll}</Button>} />;
    if (!loading && !shown.length) return <EmptyState title={words.noMatch} action={<Button onClick={() => { setFilter('all'); setSearch(''); }}>{words.showAll}</Button>} />;
    return (
      <div className={cn('-mx-3 transition-opacity duration-150', sales.isPlaceholderData && 'opacity-60')}>
        <PassTable passes={shown} figures={figures} search={scope.linkSearch()} sort={{ by: sort, direction }} onSort={sortBy} loading={loading} />
      </div>
    );
  };

  return (
    <PageArea>
      <Page>
        <PageHeader title={hubPasses.title} actions={PASSES_OPEN && !none && <CreatePass />} />
        {PASSES_OPEN && (
          <div className="mb-8 space-y-4 empty:hidden">
            {sales.data && !sales.data.salesEnabled && <SalesOffNotice reason={sales.data.salesDisabledReason} />}
            {sales.isError && sales.data && <StaleNotice retrying={sales.isFetching} onRetry={() => void sales.refetch()} />}
            <StripeAccount channelId={channelId ?? undefined} returnTo="passes" />
            {!byChannel && !none && figures === 'failed' && <LoadError retrying={sales.isFetching} onRetry={() => void sales.refetch()}>{words.failedFigures}</LoadError>}
          </div>
        )}
        {((passes.data?.length ?? 0) > 1 || narrowed || byChannel) && (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <SearchInput className="w-full sm:w-64" label={words.search} placeholder={words.search} value={search} onValueChange={setSearch} clearLabel={common.clearSearch} />
            <Segmented label={words.filter} value={filter} onChange={setFilter} options={FILTERS.map((value) => ({ value, label: words.filters[value] }))} />
            {PASSES_OPEN && <ChannelFilter scope={scope} />}
          </div>
        )}
        {list()}
      </Page>
    </PageArea>
  );
}
