import React from 'react';
import { Image } from 'lucide-react';
import { audit } from '../copy/audit';
import { cn, LinkRow, Skeleton, Thumb, YouTubeLogo } from '../ui';
import { timeAgo } from '../time';
import { SCORE_TONES } from './AuditVerdict';
import type { PastAudit } from './useAuditHistory';
import { readScore } from './verdict';

const slot = 'w-20 shrink-0 sm:w-24';
const Slot = ({ children }: { children: React.ReactNode }) => <span className={cn(slot, 'grid aspect-video place-items-center rounded-lg bg-st-fill text-st-fg-3')}>{children}</span>;

export interface AuditRowsProps {
  audits: PastAudit[];
  /** The address that opens a thumbnail audit on this page, with the filters kept. */
  addressOf: (id: number) => string;
  opened: string;
  onOpen: () => void;
}

/** Past audits, newest first: the picture and the title of the video say which one it is. */
export function AuditRows({ audits, addressOf, opened, onOpen }: AuditRowsProps) {
  return (
    <ul aria-label={audit.history.list} className="-mx-3">
      {audits.map((row) => (
        <li key={`${row.kind}-${row.item.id}`}>
          {row.kind === 'thumbnail'
            ? <LinkRow
                to={addressOf(row.item.id)}
                onClick={onOpen}
                current={opened === String(row.item.id)}
                className="gap-4 py-2"
                leading={row.item.thumbnailUrl ? <Thumb src={row.item.thumbnailUrl} alt="" className={slot} /> : <Slot><Image aria-hidden="true" className="size-5" /></Slot>}
                title={<Name name={row.item.title || row.category || audit.history.thumbnail} date={row.date} />}
                trailing={<Score value={row.item.overallScore} />}
              />
            : <LinkRow
                to={`/ai-thumbnails/channel-audit?audit=${row.item.id}`}
                className="gap-4 py-2"
                leading={<Slot><YouTubeLogo label="" className="h-4 w-auto" /></Slot>}
                title={<Name name={row.item.channelTitle || row.item.channelRef} date={row.date} />}
              />}
        </li>
      ))}
    </ul>
  );
}

const Name = ({ name, date }: { name: string; date: string }) => (
  <>
    <span className="block truncate">{name}</span>
    <span className="mt-0.5 block truncate text-ui-sm font-normal text-st-fg-2">{date && timeAgo(date)}</span>
  </>
);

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
