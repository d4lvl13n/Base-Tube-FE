import React from 'react';
import type { Funnel, SourceRow } from '../../../types/creatorBusiness';
import { hubPasses } from '../../copy/hubPasses';
import { Disclosure, Panel } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { FunnelPanel } from '../business/FunnelPanel';
import { SourceTable } from '../business/SourceTable';

const words = hubPasses.reach;

/** How many people came, started to pay and paid, and the places they came from. Nothing before the first visit. */
export function PassReach({ funnel, sources }: { funnel: Funnel; sources: readonly SourceRow[] }) {
  const [open, setOpen] = useUrlState<string>('open', '');
  if (!funnel.uniqueVisitors && !funnel.checkoutsStarted && !funnel.paid && !sources.length) return null;
  return (
    <Disclosure summary={words.title} defaultOpen={open !== ''}>
      <div className="space-y-4">
        <FunnelPanel funnel={funnel} />
        {sources.length > 0 && (
          <Panel title={words.sources} bodyClassName="px-2 pb-2 pt-3">
            <SourceTable sources={sources} open={open || null} onOpen={(key) => setOpen(key ?? '')} />
          </Panel>
        )}
      </div>
    </Disclosure>
  );
}
