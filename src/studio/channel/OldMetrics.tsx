import React from 'react';
import type { ChannelAuditV2VideoMetrics } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { formatCount, formatTime } from '../plan/format';
import { Row, Rows } from '../ui';
import { percent } from './format';

const words = copy.metrics;

/** The numbers of an audit made before each one carried its source. */
export function OldMetrics({ metrics }: { metrics: ChannelAuditV2VideoMetrics }) {
  const rows: Array<[string, string | null | undefined]> = [
    [words.impressions, metrics.impressions === null ? null : formatCount(metrics.impressions)],
    [words.ctr, metrics.ctr === null ? null : percent(metrics.ctr)],
    [words.duration, formatTime(metrics.averageViewDuration)],
    [words.traffic, metrics.dominantTrafficSource],
    [words.baseline, metrics.baselineDelta],
    [words.evidence, words.evidenceLevels[metrics.evidenceStrength]],
  ];
  return <Rows>{rows.map(([label, value]) => value && <Row key={label} label={label}>{value}</Row>)}</Rows>;
}
