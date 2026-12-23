import React, { useState } from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { useExperimentTests } from '../plan';
import { Section, ShortList } from '../plan/Section';
import { Button } from '../ui';
import { HandoffDialog } from './HandoffDialog';
import { RemakeCard } from './RemakeCard';
import type { Remake } from './readRemakes';
import { useReport } from './ReportContext';

export interface RemakeListProps {
  audit: ChannelPackagingAuditV2;
  remakes: Remake[];
  /** Nothing above asks for a thumbnail: the first card holds the main button of the page. */
  lead: boolean;
}

/** The published videos worth a new thumbnail, the most valuable first. */
export function RemakeList({ audit, remakes, lead }: RemakeListProps) {
  const { handoff } = useReport();
  const [choosing, setChoosing] = useState(false);
  const tests = useExperimentTests(audit);
  const possible = new Set(handoff.eligible.flatMap((row) => row.videoIds)).size;
  if (!remakes.length) return null;
  return (
    <>
      <Section
        title={copy.remakes.title}
        aside={possible > 1 && <Button variant="ghost" size="sm" className="-mr-2.5" onClick={() => setChoosing(true)}>{copy.remakes.several}</Button>}
      >
        <ShortList limit={3} className="space-y-10">
          {remakes.map((remake, index) => (
            <li key={remake.key}><RemakeCard remake={remake} tests={tests} lead={lead && index === 0} /></li>
          ))}
        </ShortList>
      </Section>
      <HandoffDialog open={choosing} onOpenChange={setChoosing} remakes={remakes} />
    </>
  );
}
