import React, { useState } from 'react';
import type { Pass } from '../../../../types/pass';
import { supplyCapOf } from '../../../../utils/passTerms';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, Notice, Thumb, Working } from '../../../ui';
import { passImage } from '../passHelpers';
import { PassPromise } from './PassPromise';
import { PayoutFields, payoutProblems, payoutRequest, useLinkedWallet, type Payout } from './PayoutFields';
import { ProblemNotice } from './ProblemNotice';
import { StepFooter } from './StepFooter';
import { useFirstProblem } from './useFirstProblem';
import type { NewPass } from './useNewPass';

const words = hubCreatePass.review;

export interface PublishStepProps {
  maker: NewPass;
  pass: Pass;
  payout: Payout;
  onPayout: (payout: Payout) => void;
  onDetails: () => void;
}

/** The saved draft, how the creator is paid, and the button that puts it on sale. */
export function PublishStep({ maker, pass, payout, onPayout, onDetails }: PublishStepProps) {
  const { publish, publishing, publishProblem, underWay, stuck, videos } = maker;
  const linkedWallet = useLinkedWallet();
  const [tried, setTried] = useState(false);
  const problems = payoutProblems(payout, linkedWallet);
  const { root, showFirst } = useFirstProblem<HTMLDivElement>();
  const hasCap = supplyCapOf(pass) !== null;
  const busy = publishing || (underWay && !stuck);

  const submit = () => {
    setTried(true);
    if (Object.keys(problems).length > 0) { showFirst(); return; }
    void publish(payoutRequest(payout));
  };

  return (
    <div ref={root}>
      <div className="space-y-8">
        <State maker={maker} pass={pass} />
        {!hasCap && <Notice tone="warning" title={words.capMissing} action={<Button size="sm" onClick={onDetails}>{words.setCap}</Button>} />}
        <div className="flex items-center gap-4">
          <Thumb src={videos[0]?.thumbnail_url ?? passImage(pass)} alt="" className="w-32 shrink-0 sm:w-40" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-title font-semibold text-st-fg">{pass.title}</p>
            {videos.length > 0 && <p className="mt-1 text-ui-sm tabular-nums text-st-fg-2">{hubCreatePass.videos.count(videos.length)}</p>}
          </div>
        </div>
        <PassPromise pass={pass}>
          <PayoutFields payout={payout} problems={tried ? problems : {}} linkedWallet={linkedWallet} disabled={busy} onChange={onPayout} />
        </PassPromise>
      </div>
      <StepFooter
        onBack={publishing || underWay ? undefined : onDetails}
        status={publishing && <Working>{words.publishing}</Working>}
        notice={publishProblem && <ProblemNotice title={hubCreatePass.publishFailed} problem={publishProblem} />}
      >
        {/* While the server is still at it, a second try would only be refused. */}
        {(publishing || !busy) && <Button variant="primary" loading={publishing} disabled={!hasCap} onClick={submit}>{stuck ? words.publishAgain : words.publish}</Button>}
      </StepFooter>
    </div>
  );
}

/** What happened to the last try, when it was not answered here. */
function State({ maker, pass }: { maker: NewPass; pass: Pass }) {
  if (maker.underWay) {
    return maker.stuck
      ? <Notice tone="warning" title={words.stuck} />
      : <Notice role="status" title={words.underWay}><p>{words.underWayHint}</p></Notice>;
  }
  if (pass.publish_status !== 'publish_failed' || maker.publishing || maker.publishProblem) return null;
  return <Notice tone="warning" title={words.lastFailed}><p>{words.lastFailedHint}</p></Notice>;
}
