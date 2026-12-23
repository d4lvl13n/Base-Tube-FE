import { useEffect, useRef } from 'react';
import type { ChannelAuditResult } from '../../types/ctr';

/**
 * Development only: a report without a server.
 *   v2    ?fixture=v2 | preview | syncing | mismatched | reauth | v1
 *   v2.1  ?fixture=v21preview | partial | full | uploaded | stale | hybrid
 * The import is lazy, so the fixtures never reach a production bundle.
 */
export function useReportFixture(search: string, onReport: (audit: ChannelAuditResult) => void) {
  const which = new URLSearchParams(search).get('fixture');
  const show = useRef(onReport);
  show.current = onReport;
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || !which) return;
    let cancelled = false;
    void import('../../mocks/channelAuditV2.fixture').then((all) => {
      if (cancelled) return;
      const fixtures: Record<string, ChannelAuditResult> = {
        v1: all.channelAuditV1LegacyFixture,
        preview: all.channelAuditV2PreviewFixture,
        syncing: all.channelAuditV2SyncingFixture,
        mismatched: all.channelAuditV2MismatchedFixture,
        reauth: all.channelAuditV2ReauthFixture,
        v21preview: all.channelAuditV21PreviewFixture,
        partial: all.channelAuditV21ConnectedPartialFixture,
        full: all.channelAuditV21ConnectedFullFixture,
        uploaded: all.channelAuditV21UploadedFixture,
        stale: all.channelAuditV21UploadedStaleFixture,
        hybrid: all.channelAuditV21HybridFixture,
      };
      show.current(fixtures[which] ?? all.channelAuditV2Fixture);
    });
    return () => { cancelled = true; };
  }, [which]);
}
