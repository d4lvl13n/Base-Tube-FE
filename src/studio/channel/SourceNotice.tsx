import React from 'react';
import { isPerVideoMetricsV21, type ChannelPackagingAuditV2, type MetricDataset } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { Button, Notice } from '../ui';
import { readSource } from './reportParts';

const STALE_DAYS = 30;

/** The files the creator imported, each once. */
function importedFiles(audit: ChannelPackagingAuditV2): MetricDataset[] {
  const files = new Map<string, MetricDataset>();
  (audit.perVideo ?? []).forEach(({ metrics }) => {
    if (isPerVideoMetricsV21(metrics)) metrics.datasets.filter((set) => set.trust === 'self_reported').forEach((set) => files.set(set.id, set));
  });
  return Array.from(files.values());
}

export const isStale = (file: MetricDataset, now = Date.now()): boolean => {
  const until = Date.parse(file.coverage.kind === 'lifetime' ? file.asOf : file.coverage.endDate);
  return Number.isFinite(until) && now - until > STALE_DAYS * 86_400_000;
};

export interface SourceNoticeProps {
  audit: ChannelPackagingAuditV2;
  /** The table of numbers is under it, and names the source and the delay of each column itself. */
  measured: boolean;
  onImport: () => void;
}

/** What to know before reading the numbers: an old file, a file nobody checked, or numbers still on their way. */
export function SourceNotice({ audit, measured, onImport }: SourceNoticeProps) {
  const { source } = copy;
  if (importedFiles(audit).some((file) => isStale(file))) {
    return <Notice tone="warning" action={<Button size="sm" onClick={onImport}>{source.importAgain}</Button>}><p>{source.stale}</p></Notice>;
  }
  if (audit.dataMode === 'uploaded') return <Notice><p>{source.uploaded}</p></Notice>;
  return !measured && readSource(audit).syncing ? <Notice><p>{source.syncing}</p></Notice> : null;
}
