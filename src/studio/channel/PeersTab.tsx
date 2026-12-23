import React, { useMemo } from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { PlanPeers } from '../plan';
import { Approaches } from './Approaches';
import { References } from './References';

/** Videos of other channels worth learning from, each shown once, and what to take from it. */
export function PeersTab({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const references = audit.publicResearch?.references;
  const rest = useMemo(() => {
    const known = (references ?? []).map((reference) => reference.videoId);
    const examples = (audit.swipeFile?.examples ?? []).filter((example) => !known.some((id) => example.videoUrl?.includes(id)));
    return { ...audit, swipeFile: { ...audit.swipeFile, examples } };
  }, [audit, references]);
  const match = rest.swipeFile.examples.length > 0 ? rest.swipeFile.size?.match : undefined;
  // Much larger channels are there for inspiration: the page must say so.
  const size = match === 'aspirational' ? copy.peers.larger : match === 'mixed' ? copy.peers.mixed : null;
  return (
    <div className="flex flex-col gap-12">
      <References references={references ?? []} transfers={audit.publicReview?.referenceTransfers} />
      <Approaches approaches={audit.publicReview?.packagingApproaches} references={references ?? []} />
      <div className="flex flex-col gap-6 empty:hidden">
        <PlanPeers audit={rest} />
        {size && <p className="text-ui-sm text-st-fg-2">{size}</p>}
      </div>
    </div>
  );
}
