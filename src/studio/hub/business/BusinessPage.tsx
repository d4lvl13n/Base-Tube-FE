import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { hubBusiness } from '../../copy/hubBusiness';
import type { DateRange } from '../../../types/creatorBusiness';
import { PageArea } from '../../shell/AppFrame';
import { cn, Notice, Page, PageHeader } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { ChannelFilter, PeriodFilter, ScopedError, StaleNotice } from './shared';
import type { BusinessScope } from './useBusinessScope';

interface Answer { range?: DateRange | null; scope?: { channels: Array<{ id: number; name: string }> } }

interface BusinessPageProps<T extends Answer> {
  title: string;
  scope: BusinessScope;
  /** The page's own numbers. */
  query: UseQueryResult<T, unknown>;
  /** What is missing when they cannot be read: "your customers". */
  what: string;
  /** False when a period means nothing to the page. */
  periods?: boolean;
  /** Buttons after the channel and the period. */
  actions?: React.ReactNode;
  /** Search and filters: they stay while the numbers load or fail. */
  tools?: React.ReactNode;
  /** The shape of the page while its first numbers load. */
  skeleton: React.ReactNode;
  children: (data: T) => React.ReactNode;
}

/**
 * The frame of a business page: its name, the channel and the period, then its numbers. While new
 * numbers load the last ones stay, dimmed; when they cannot be read, the page says so.
 */
export function BusinessPage<T extends Answer>({ title, scope, query, what, periods = true, actions, tools, skeleton, children }: BusinessPageProps<T>) {
  const { data, isError, isFetching, isPlaceholderData } = query;
  const retry = () => void query.refetch();
  if (!PASSES_OPEN) {
    return <PageArea><Page><PageHeader title={title} /><Notice>{hubBusiness.passesClosed}</Notice></Page></PageArea>;
  }
  return (
    <PageArea>
      <Page>
        <PageHeader
          title={title}
          actions={<><ChannelFilter scope={scope} apiChannels={data?.scope?.channels} />{periods && <PeriodFilter scope={scope} range={data?.range} />}{actions}</>}
        />
        <div className="space-y-6">
          {periods && scope.period.error && <Notice tone="warning" title={scope.period.error}>{hubBusiness.period.defaultShown}</Notice>}
          {tools}
          {data ? (
            <>
              {isError && <StaleNotice onRetry={retry} retrying={isFetching} />}
              <div aria-busy={isFetching} className={cn('space-y-6 transition-opacity duration-150', isPlaceholderData && 'opacity-60')}>{children(data)}</div>
            </>
          ) : isError ? <ScopedError error={query.error} onRetry={retry} retrying={isFetching} scope={scope} what={what} /> : skeleton}
        </div>
      </Page>
    </PageArea>
  );
}

/** A part of a page that an address points to (`#selling-readiness`) is brought on screen once it is drawn. */
export function useArrival(id: string, drawn: boolean): boolean {
  const asked = useLocation().hash === `#${id}`;
  useEffect(() => {
    if (asked && drawn) document.getElementById(id)?.scrollIntoView?.({ block: 'start' });
  }, [id, asked, drawn]);
  return asked;
}

/** Room above such a part for what sticks to the top of a phone. */
export const ARRIVAL_CLASS = 'scroll-mt-[calc(var(--st-page-sticky)+1.5rem)]';
