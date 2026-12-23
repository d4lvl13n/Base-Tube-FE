import React, { useEffect, useRef, useState } from 'react';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { PageArea } from '../../../shell/AppFrame';
import { Badge, ButtonLink, cn, EmptyState, InfoTip, LoadError, Page, PageHeader, Skeleton, Steps } from '../../../ui';
import { useUrlState } from '../../../useUrlState';
import { SIMULATOR_ROOM, SimulatorPanel } from '../../monetization/SimulatorPanel';
import { ConnectYouTube } from './ConnectYouTube';
import { DetailsStep } from './DetailsStep';
import type { Payout } from './PayoutFields';
import { PublishedView } from './PublishedView';
import { PublishStep } from './PublishStep';
import { isTieredForm, validVideoRows, type PassForm } from './types';
import { useDraftAddress } from './useDraftAddress';
import { useNewPass } from './useNewPass';
import { useYouTubeConnection } from './useYouTubeConnection';
import { VideosStep } from './VideosStep';

const words = hubCreatePass;
const STEPS = ['videos', 'details', 'publish'] as const;
type StepName = (typeof STEPS)[number];
/** Passes are registered on the test network unless the site is set up otherwise. */
const TEST_NETWORK = process.env.REACT_APP_TESTNET_MODE !== 'false';

/** Creates a pass in three steps, or finishes the draft in the address. */
export default function CreatePassPage() {
  const { draftId, round, own } = useDraftAddress();
  return <PageArea><PassMaker key={round} draftId={draftId} onDraft={own} /></PageArea>;
}

function PassMaker({ draftId, onDraft }: { draftId: string; onDraft: (id: string) => void }) {
  const youtube = useYouTubeConnection();
  const maker = useNewPass(draftId);
  const { form, pass, loading, loadFailed, unsaved } = maker;
  const [asked, setStep] = useUrlState<StepName>('step', draftId ? 'publish' : 'videos', STEPS);
  const [simulator, setSimulator] = useState(false);
  const [typedPayout, setPayout] = useState<Payout | null>(null);
  const payout = typedPayout ?? { preference: pass?.creator_settlement_preference ?? '', address: '' };

  // A step opens when the ones before it are done. What is published is what is saved, and nothing changes while it is.
  const locked = maker.publishing || maker.underWay;
  const open: Record<StepName, boolean> = {
    videos: !locked,
    details: !locked && (Boolean(pass) || validVideoRows(form.src_urls).length > 0),
    publish: Boolean(pass) && !unsaved,
  };
  const step: StepName = locked ? 'publish' : open[asked] ? asked : open.details ? 'details' : 'videos';
  useEffect(() => { if (!loading && !loadFailed && step !== asked) setStep(step); }, [loading, loadFailed, step, asked, setStep]);
  const go = (next: StepName) => setStep(next, { push: true });
  const place = useStepPlace(step);

  if (loadFailed) return <Page width="medium"><PageHeader title={words.title} /><DraftError error={loadFailed.error} retrying={loadFailed.isFetching} onRetry={() => void loadFailed.refetch()} /></Page>;
  if (pass && maker.published) return <Page width="narrow"><PublishedView pass={pass} videos={maker.videos} /></Page>;

  // A new pass needs the connection; a saved draft already has its videos.
  const gated = !draftId && !pass && !youtube.linked;
  const waiting = loading || (gated && youtube.pending);
  const ready = !gated && !waiting;
  const estimating = ready && simulator && step === 'details';
  return (
    <div className={cn(estimating && SIMULATOR_ROOM)}>
      <Page width="medium">
        <PageHeader
          title={words.title}
          actions={TEST_NETWORK && <span className="flex items-center gap-1.5"><Badge>{words.testNetwork.badge}</Badge><InfoTip label={words.testNetwork.about}>{words.testNetwork.info}</InfoTip></span>}
          tabs={ready && <Steps<StepName> label={words.progress} current={step} onGo={go} className="-ml-2" steps={STEPS.map((value) => ({ value, label: words.steps[value], disabled: !open[value] }))} />}
        />
        {waiting ? <Waiting /> : gated ? (youtube.unread ? <LoadError onRetry={youtube.retry}>{hubChannels.youtube.unread}</LoadError> : <ConnectYouTube />) : (
          <div ref={place} role="group" aria-label={words.steps[step]} tabIndex={-1} className="outline-none">
            {step === 'videos' && <VideosStep maker={maker} onNext={() => go('details')} />}
            {step === 'details' && <DetailsStep maker={maker} onBack={() => go('videos')} onVideos={() => go('videos')} onSaved={(id) => { onDraft(id); go('publish'); }} onEstimate={() => setSimulator(true)} />}
            {step === 'publish' && pass && <PublishStep maker={maker} pass={pass} payout={payout} onPayout={setPayout} onDetails={() => go('details')} />}
          </div>
        )}
      </Page>
      <SimulatorPanel open={estimating} onClose={() => setSimulator(false)} linked={linkedPass(form)} />
    </div>
  );
}

const linkedPass = (form: PassForm) => ({
  price: form.price_cents === undefined ? undefined : form.price_cents / 100,
  cap: form.supply_cap,
  currency: form.currency,
  tiers: isTieredForm(form) ? form.price_tiers : undefined,
});

/** The address keeps its path from one step to the next, so the frame does not move: the new step starts at the top of the page, with the focus. */
function useStepPlace(step: StepName) {
  const place = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    const node = place.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    const main = node.closest('main');
    if (main) main.scrollTop = 0;
  }, [step]);
  return place;
}

function DraftError({ error, retrying, onRetry }: { error: unknown; retrying: boolean; onRetry: () => void }) {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  if (status !== 404) return <LoadError onRetry={onRetry} retrying={retrying}>{words.draft.failed}</LoadError>;
  return <EmptyState title={words.draft.missing} action={<ButtonLink variant="solid" to="/creator-hub/create-content-pass">{words.draft.startOver}</ButtonLink>} />;
}

const Waiting = () => (
  <div role="status">
    <span className="sr-only">{words.loading}</span>
    <Skeleton className="mb-5 h-6 w-56" />
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="aspect-video rounded-lg" />)}
    </div>
  </div>
);
