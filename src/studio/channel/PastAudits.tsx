import React, { useState } from 'react';
import type { ChannelAuditSummary } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { common } from '../copy/common';
import { timeAgo } from '../time';
import { Button, LinkRow, LoadError } from '../ui';
import { channelName } from './address';
import { ChannelAvatar } from './ChannelAvatar';
import type { usePastAudits } from './usePastAudits';

const FIRST = 6;

/** The channels audited before, newest first. A row opens its report. */
export function PastAudits({ past }: { past: ReturnType<typeof usePastAudits> }) {
  const [all, setAll] = useState(false);
  if (past.failed) return <LoadError onRetry={past.retry}>{copy.past.failed}</LoadError>;
  const audits = past.audits ?? [];
  if (!audits.length) return null;
  const long = audits.length > FIRST + 1;
  return (
    <section aria-label={copy.past.title}>
      <h2 className="mb-2 text-title font-semibold text-st-fg">{copy.past.title}</h2>
      <ul className="-mx-3">
        {(long && !all ? audits.slice(0, FIRST) : audits).map((audit) => <li key={audit.id}><PastRow audit={audit} /></li>)}
      </ul>
      {long && !all && <Button variant="ghost" size="sm" className="-ml-2.5 mt-2" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </section>
  );
}

function PastRow({ audit }: { audit: ChannelAuditSummary }) {
  const name = audit.channelTitle || channelName(audit.channelRef);
  return <LinkRow to={`?audit=${audit.id}`} leading={<ChannelAvatar name={name} />} title={name} trailing={audit.createdAt && timeAgo(audit.createdAt)} />;
}
