import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { planParts } from '../plan';
import { readRemakes } from './readRemakes';
import { REPORT_VIEWS, type ReportView } from './useReportAddress';

/** Where the numbers of this audit come from, and what the creator can do about it. */
export interface AuditSource {
  syncing: boolean;
  mismatched: boolean;
  expired: boolean;
  /** Older audits: one way to connect. */
  askConnect: boolean;
  /** Audits that can also read a YouTube Studio file. */
  askSource: boolean;
}

export function readSource(audit: ChannelPackagingAuditV2): AuditSource {
  const { analyticsStatus, connectionStatus, dataMode, mode } = audit;
  const syncing = analyticsStatus === 'syncing' || connectionStatus === 'syncing';
  const expired = analyticsStatus === 'reauth_required' || connectionStatus === 'reauth_required';
  const mismatched = connectionStatus === 'mismatched';
  return {
    syncing,
    mismatched,
    expired,
    askConnect: !dataMode && !mismatched && ((mode === 'preview' && !syncing) || expired),
    askSource: Boolean(dataMode) && !mismatched && !syncing && (dataMode === 'preview' || expired),
  };
}

/** True when the audit rests on numbers only the creator can see. */
export const isPrivate = (audit: ChannelPackagingAuditV2): boolean =>
  Boolean(audit.connectedAnalysis) || (audit.dataMode ? audit.dataMode !== 'preview' : audit.mode === 'connected');

/** The tabs of a report, in order. One with nothing to show is not drawn. */
export function readViews(audit: ChannelPackagingAuditV2): ReportView[] {
  const plan = planParts(audit);
  const { remakes, corrections, nothingWrong } = readRemakes(audit);
  const source = readSource(audit);
  const shown: Record<ReportView, boolean> = {
    next: plan.next || remakes.length > 0 || corrections.length > 0 || nothingWrong,
    videos: plan.videos || (audit.perVideo?.length ?? 0) > 0,
    numbers: plan.numbers || Boolean(audit.connectedAnalysis) || source.mismatched || source.askConnect || source.askSource,
    peers: plan.peers || Boolean(audit.publicResearch?.references?.length),
  };
  return REPORT_VIEWS.filter((view) => shown[view]);
}
