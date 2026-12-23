import React, { useId, useState } from 'react';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { channel as copy } from '../copy/channel';
import { plan } from '../copy/plan';
import type { ExperimentTests } from '../plan';
import { Badge, Button, cn, Disclosure } from '../ui';
import { RemakeDetails } from './RemakeDetails';
import { RemakeVideos } from './RemakeVideos';
import type { Remake } from './readRemakes';
import { useReport } from './ReportContext';

export interface RemakeCardProps {
  remake: Remake;
  /** What happened with the test of this thumbnail, when the creator follows it here. */
  tests?: ExperimentTests;
  /** The one thing to do on this screen: its button is filled. */
  lead?: boolean;
}

/** The thumbnail as it is, what to change on it, and the button that starts the new one. */
export function RemakeCard({ remake, tests, lead = false }: RemakeCardProps) {
  const { find, titleOf, create } = useReport();
  const videoIds = remake.videoIds.filter((id) => find(id));
  const [chosen, setChosen] = useState(videoIds[0] ?? '');
  const id = useId();
  const timing = remake.decision?.actionAssessment?.opportunity.status;
  const optional = !timing && remake.decision?.category === 'creative_exploration';
  const failure = create.failure?.key === remake.key ? create.failure.error : null;
  const testForm = tests?.formOf(remake.experiment.id);

  return (
    <article aria-labelledby={id} className={cn('grid min-w-0 gap-x-8 gap-y-4', chosen && 'md:grid-cols-[18rem_minmax(0,1fr)]')}>
      {chosen && <RemakeVideos videoIds={videoIds} chosen={chosen} onChoose={setChosen} />}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 id={id} className="min-w-0 text-title font-semibold text-st-fg">{remake.title}</h3>
          {(timing || optional) && <Badge>{timing ? copy.remakes.timing[timing] : copy.remakes.optional}</Badge>}
        </div>
        <p className="mt-1.5 text-ui text-st-fg-2">{remake.change}</p>
        <Button
          variant={lead ? 'primary' : 'secondary'}
          size={lead ? 'lg' : 'md'}
          className="mt-4"
          loading={create.busy === remake.key}
          disabled={Boolean(create.busy)}
          onClick={() => void create.start(remake, chosen, chosen && titleOf(chosen))}
        >
          {copy.remakes.create}
        </Button>
        {failure && <p role="alert" className="mt-2 text-ui-sm text-st-danger-fg"><StudioErrorText error={failure} /></p>}
        <div className="mt-3">
          <Disclosure summary={copy.remakes.why}><RemakeDetails remake={remake} /></Disclosure>
          {testForm && (
            <Disclosure summary={plan.tracking.title} value={tests?.stateOf(remake.experiment.id)}>
              <p className="mb-4 text-ui-sm text-st-fg-2">{plan.tracking.info}</p>
              {testForm}
            </Disclosure>
          )}
        </div>
      </div>
    </article>
  );
}
