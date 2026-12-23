import React from 'react';
import { Image } from 'lucide-react';
import { type AuditSession, auditSessionState } from '../../hooks/channelAuditSession';
import { channelName } from '../channel/address';
import { audit } from '../copy/audit';
import { cn, LinkRow, Skeleton, Thumb, Working, YouTubeLogo } from '../ui';
import { shapeOf, versionLabel } from '../project/versions';
import { dayAndTime } from '../time';
import { SCORE_TONES } from './AuditVerdict';
import type { PastAudit } from './useAuditHistory';
import { readScore } from './verdict';

const slot = 'w-20 shrink-0 sm:w-24';
const Slot = ({ children }: { children: React.ReactNode }) => <span className={cn(slot, 'grid aspect-video place-items-center rounded-lg bg-st-fill text-st-fg-3')}>{children}</span>;

export interface AuditRowsProps {
  audits: PastAudit[];
  /** The channel audit that has no report yet. */
  waiting?: AuditSession | null;
  /** The address that opens a thumbnail audit on this page, with the filters kept. */
  addressOf: (id: number) => string;
  opened: string;
  onOpen: () => void;
}

/** Audits, newest first: the picture, the title and the exact time say which one it is. */
export function AuditRows({ audits, waiting, addressOf, opened, onOpen }: AuditRowsProps) {
  return (
    <ul aria-label={audit.history.list} className="-mx-3">
      {waiting && (
        <li key={waiting.requestKey}>
          <LinkRow
            to="/ai-thumbnails/channel-audit"
            className="gap-4 py-2"
            leading={<Slot><YouTubeLogo label="" className="h-4 w-auto" /></Slot>}
            title={channelName(waiting.channel)}
            detail={<Facts>{auditSessionState(waiting) === 'running' ? <Working>{audit.history.running}</Working> : <span>{auditSessionState(waiting) === 'failed' ? audit.history.stopped : audit.history.unknown}</span>}<span>{dayAndTime(waiting.startedAt)}</span></Facts>}
          />
        </li>
      )}
      {audits.map((row) => (
        <li key={`${row.kind}-${row.item.id}`}>
          {row.kind === 'thumbnail'
            ? <LinkRow
                to={addressOf(row.item.id)}
                onClick={onOpen}
                current={opened === String(row.item.id)}
                className="gap-4 py-2"
                leading={row.item.thumbnailUrl ? <Thumb src={row.item.thumbnailUrl} alt="" className={slot} />
                  : row.item.imagePreview ? <Thumb src={row.item.imagePreview} alt="" fit="contain" className={slot} />
                    : <Slot><Image aria-hidden="true" className="size-5" /></Slot>}
                title={row.item.title || row.category || audit.history.thumbnail}
                detail={dayAndTime(row.date)}
                trailing={<Score value={row.item.overallScore} />}
              />
            : row.kind === 'project' ? <LinkRow
                to={`/ai-thumbnails/projects/${row.item.projectId}?version=${row.item.version.id}&tab=audit`}
                className="gap-4 py-2"
                leading={<Thumb src={row.item.version.asset?.url} alt="" fit={shapeOf(row.item.version) === 'portrait' ? 'contain' : 'cover'} className={slot} />}
                title={row.item.projectName}
                detail={<Facts><span>{dayAndTime(row.date)}</span><span>{versionLabel(row.item.version)}</span></Facts>}
                trailing={audit.history.fixes(row.item.findingCount)}
              />
            : <LinkRow
                to={`/ai-thumbnails/channel-audit?audit=${row.item.id}`}
                className="gap-4 py-2"
                leading={<Slot><YouTubeLogo label="" className="h-4 w-auto" /></Slot>}
                title={row.item.channelTitle || channelName(row.item.channelRef)}
                detail={dayAndTime(row.date)}
              />}
        </li>
      ))}
    </ul>
  );
}

/** Two facts on one line, or one above the other where there is no room. */
const Facts = ({ children }: { children: React.ReactNode }) => <span className="flex min-w-0 flex-wrap gap-x-3">{children}</span>;

function Score({ value }: { value: number | string }) {
  const { text, tone } = readScore(value);
  return <span className={cn('text-title font-semibold', SCORE_TONES[tone])}>{text}<span className="sr-only"> {audit.result.outOfSpoken}</span></span>;
}

/** The list before it is read, row for row. */
export function AuditRowsSkeleton() {
  return (
    <div>
      {Array.from({ length: 7 }, (_, row) => (
        <div key={row} className="flex items-center gap-4 py-2">
          <Skeleton className={cn(slot, 'aspect-video rounded-lg')} />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3.5 w-20" /></div>
          <Skeleton className="mr-9 h-5 w-7" />
        </div>
      ))}
    </div>
  );
}
