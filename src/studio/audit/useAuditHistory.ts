import { useEffect, useState } from 'react';
import ctrApi from '../../api/ctr';
import type { useCTREngine } from '../../hooks/useCTREngine';
import type { AuditHistoryItem, ChannelAuditSummary } from '../../types/ctr';
import { categoryName } from './verdict';

type Engine = Pick<ReturnType<typeof useCTREngine>, 'isAuthenticated' | 'auditHistory' | 'auditHistoryPagination' | 'isLoadingAuditHistory' | 'loadAuditHistory' | 'error' | 'clearError'>;

export type PastAudit = { category: string; date: string } & (
  | { kind: 'thumbnail'; item: AuditHistoryItem }
  | { kind: 'channel'; item: ChannelAuditSummary }
);

const time = (date: string) => Date.parse(date) || 0;

/**
 * Thumbnail and channel audits in one list, newest first. Thumbnail audits arrive page by
 * page: a channel audit older than the last one read waits, so nothing slips in above later.
 */
export function mergeAudits(thumbnails: AuditHistoryItem[], channels: ChannelAuditSummary[], hasMore: boolean): PastAudit[] {
  const oldest = hasMore ? Math.min(...thumbnails.map((item) => time(item.createdAt))) : -Infinity;
  return [
    ...thumbnails.map((item): PastAudit => ({ kind: 'thumbnail', item, category: categoryName(item.detectedNiche), date: item.createdAt })),
    ...channels.map((item): PastAudit => ({ kind: 'channel', item, category: categoryName(item.niche), date: item.createdAt ?? '' })).filter((row) => time(row.date) >= oldest),
  ].sort((a, b) => time(b.date) - time(a.date));
}

export function useAuditHistory(engine: Engine) {
  const { isAuthenticated, auditHistory, auditHistoryPagination: page, isLoadingAuditHistory: loading, loadAuditHistory } = engine;
  const [channels, setChannels] = useState<ChannelAuditSummary[] | null>(null);
  useEffect(() => {
    if (!isAuthenticated) return;
    let current = true;
    ctrApi.listChannelAudits().then((audits) => { if (current) setChannels(audits); }, () => { if (current) setChannels([]); });
    void loadAuditHistory();
    return () => { current = false; };
  }, [isAuthenticated, loadAuditHistory]);

  const hasMore = Boolean(page?.hasMore);
  return {
    /** Null until both lists have answered: one placeholder, then the whole list. */
    audits: channels && (page || engine.error) ? mergeAudits(auditHistory, channels, hasMore) : null,
    failed: Boolean(engine.error) && !loading,
    hasMore,
    loading,
    more: () => { if (page && !loading) { engine.clearError(); void loadAuditHistory(20, page.offset, false); } },
    retry: () => { engine.clearError(); void (page ? loadAuditHistory(20, page.offset, false) : loadAuditHistory()); },
  };
}
