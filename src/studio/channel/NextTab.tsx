import React, { useMemo } from 'react';
import { CircleCheck } from 'lucide-react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { PlanNext } from '../plan';
import { Corrections } from './Corrections';
import { RemakeList } from './RemakeList';
import { readRemakes } from './readRemakes';

/** What to film next, then what to redo and correct on the videos already online. */
export function NextTab({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const { remakes, corrections, nothingWrong } = useMemo(() => readRemakes(audit), [audit]);
  const planLeads = Boolean(audit.publicReview?.creatorPlan?.ideas?.length);
  return (
    <div className="flex flex-col gap-12">
      <PlanNext audit={audit} />
      <RemakeList key={audit.id} audit={audit} remakes={remakes} lead={!planLeads} />
      <Corrections corrections={corrections} />
      {nothingWrong && (
        <p className="flex items-center gap-2 text-ui text-st-fg-2">
          <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-st-success-fg" />{copy.remakes.nothingWrong}
        </p>
      )}
    </div>
  );
}
