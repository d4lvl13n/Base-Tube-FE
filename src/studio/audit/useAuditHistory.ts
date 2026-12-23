import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import ctrApi from '../../api/ctr';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import type { useCTREngine } from '../../hooks/useCTREngine';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import type { AuditHistoryItem, ChannelAuditSummary } from '../../types/ctr';
import type { StudioAuditSummary } from '../../types/thumbnailStudio';
import { useRunningAudit } from '../channel/useRunningAudit';
import { categoryName } from './verdict';

type Engine = Pick<ReturnType<typeof useCTREngine>, 'isAuthenticated' | 'auditHistory' | 'auditHistoryPagination' | 'isLoadingAuditHistory' | 'loadAuditHistory' | 'error' | 'clearError'>;

export type PastAudit = { category: string; date: string } & (
  | { kind: 'thumbnail'; item: AuditHistoryItem }
  | { kind: 'project'; item: StudioAuditSummary }
  | { kind: 'channel'; item: ChannelAuditSummary }
);

const time = (date: string) => Date.parse(date) || 0;

const oldestOf = (items: Array<{ createdAt: string }>) => Math.min(...items.map((item) => time(item.createdAt)));

/**
 * Every audit in one list, newest first. Those of thumbnails and of projects arrive page by
 * page: what is older than the last one read waits, so nothing slips in above later.
 */
export function mergeAudits(thumbnails: AuditHistoryItem[], channels: ChannelAuditSummary[], hasMore: boolean, projects: StudioAuditSummary[] = [], moreProjects = false): PastAudit[] {
  const oldest = Math.max(hasMore ? oldestOf(thumbnails) : -Infinity, moreProjects ? oldestOf(projects) : -Infinity);
  return [
    ...thumbnails.map((item): PastAudit => ({ kind: 'thumbnail', item, category: categoryName(item.detectedNiche), date: item.createdAt })),
    ...projects.map((item): PastAudit => ({ kind: 'project', item, category: '', date: item.createdAt })),
    ...channels.map((item): PastAudit => ({ kind: 'channel', item, category: categoryName(item.niche), date: item.createdAt ?? '' })),
  ].filter((row) => time(row.date) >= oldest).sort((a, b) => time(b.date) - time(a.date));
}

export function useAuditHistory(engine: Engine) {
  const { isAuthenticated, auditHistory, auditHistoryPagination: page, isLoadingAuditHistory: loading, loadAuditHistory } = engine;
  const [channels, setChannels] = useState<ChannelAuditSummary[] | null>(null);
  const account = useStudioAccount();
  const session = useRunningAudit(account);
  // The report that just arrived is in the list too.
  const arrived = session?.status === 'completed' ? session.requestKey : null;
  useEffect(() => {
    if (!isAuthenticated) return;
    let current = true;
    ctrApi.listChannelAudits().then((audits) => { if (current) setChannels(audits); }, () => { if (current) setChannels((known) => known ?? []); });
    return () => { current = false; };
  }, [isAuthenticated, arrived]);
  useEffect(() => { if (isAuthenticated) void loadAuditHistory(); }, [isAuthenticated, loadAuditHistory]);
  const projects = useInfiniteQuery({
    queryKey: ['thumbnail-studio', account, 'audits'],
    queryFn: ({ pageParam }) => thumbnailStudioApi.accountAudits(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor || undefined,
    enabled: isAuthenticated,
    retry: false,
  });

  const moreThumbnails = Boolean(page?.hasMore);
  const hasMore = moreThumbnails || projects.hasNextPage;
  const busy = loading || projects.isFetching;
  const readThumbnails = () => { engine.clearError(); void (page ? loadAuditHistory(20, page.offset, false) : loadAuditHistory()); };
  const readProjects = () => void (projects.data ? projects.fetchNextPage() : projects.refetch());
  return {
    /** The channel audit in progress, or that ended without a report. */
    waiting: session && session.status !== 'completed' ? session : null,
    /** Null until every list has answered: one placeholder, then the whole list. */
    audits: channels && (page || engine.error) && !projects.isPending
      ? mergeAudits(auditHistory, channels, moreThumbnails, projects.data?.pages.flatMap((read) => read.items), projects.hasNextPage) : null,
    failed: (Boolean(engine.error) || projects.isError) && !busy,
    hasMore,
    loading: busy,
    more: () => { if (busy) return; if (moreThumbnails) readThumbnails(); if (projects.hasNextPage) readProjects(); },
    retry: () => { if (engine.error) readThumbnails(); if (projects.isError) readProjects(); },
  };
}
