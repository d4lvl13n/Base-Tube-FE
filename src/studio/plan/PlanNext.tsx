import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { studioCreateUrlForIdea } from '../../utils/studioDraft';
import { plan as copy } from '../copy/plan';
import { Button, Thumb } from '../ui';
import { BreakoutPair } from './BreakoutPair';
import { EvidenceList } from './Evidence';
import { OpenRow, RowThumb } from './OpenRow';
import { PeerVideo } from './PeerVideo';
import { Point, Section } from './Section';
import type { PlanVideo } from './readNumbers';
import type { PlanIdea, PlanModel, PlanMove, PlanTest } from './readPlan';
import { usePlan } from './usePlan';

/** What to film next: one idea first, with its image and its button; everything else opens from a row. */
export function PlanNext({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const model = usePlan(audit);
  const { numbers: { statement: [first, ...rest], breakout }, ideas, moves, test } = model;
  if (!first && !breakout && !ideas.length && !moves.length && !test) return null;
  const [idea, ...otherIdeas] = ideas;
  const [move, ...otherMoves] = idea ? [undefined, ...moves] : moves;
  return (
    <div className="space-y-10">
      {(first || breakout) && (
        <div className="space-y-4">
          {first && (
            <p className="text-title text-st-fg-2">
              <span className="font-medium text-st-fg">{first}</span> {rest.join(' ')}
            </p>
          )}
          {breakout && <BreakoutPair breakout={breakout} />}
        </div>
      )}
      {idea && <Lead section={copy.next.lead} title={idea.title} video={idea.basedOn}><IdeaBody idea={idea} lead /></Lead>}
      {move && <Lead section={copy.next.leadMove} title={move.title} video={move.video}><MoveBody move={move} model={model} /></Lead>}
      {otherIdeas.length > 0 && (
        <Section title={copy.next.ideas}>
          <ul>{otherIdeas.map((row) => <OpenRow key={row.title} image={<RowThumb video={row.basedOn} />} title={row.title}><IdeaBody idea={row} /></OpenRow>)}</ul>
        </Section>
      )}
      {otherMoves.length > 0 && (
        <Section title={move ? copy.next.moreMoves : copy.next.moves}>
          <ul>{otherMoves.map((row) => row && <OpenRow key={row.title} image={<RowThumb video={row.video} />} title={row.title}><MoveBody move={row} model={model} /></OpenRow>)}</ul>
        </Section>
      )}
      {test && <TestBriefs test={test} />}
    </div>
  );
}

/** The one thing to do next. The image is the largest thing on the page. */
function Lead({ section, title, video, children }: { section: string; title: string; video?: PlanVideo; children: React.ReactNode }) {
  return (
    <Section title={section}>
      <div className="grid items-center gap-x-8 gap-y-5 md:grid-cols-2">
      {video && (
        <figure className="min-w-0">
          <Thumb src={video.thumbnailUrl} alt="" eager className="rounded-xl" />
          <figcaption className="mt-2 truncate text-ui-sm text-st-fg-3">{copy.next.basedOn(video.title)}</figcaption>
        </figure>
      )}
      <div className="min-w-0">
        <h3 className="text-heading font-semibold text-st-fg">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
      </div>
    </Section>
  );
}

function IdeaBody({ idea, lead = false }: { idea: PlanIdea; lead?: boolean }) {
  const navigate = useNavigate();
  const account = useStudioAccount();
  return (
    <>
      <dl className="space-y-3">
        <Point label={copy.next.thumbnail} strong>{idea.brief}</Point>
        <Point label={copy.next.why}>{idea.why}</Point>
      </dl>
      <Button
        variant={lead ? 'primary' : 'secondary'}
        size={lead ? 'lg' : 'md'}
        className="mt-5"
        onClick={() => navigate(studioCreateUrlForIdea(idea.title, idea.brief, account))}
      >
        {copy.next.create}
      </Button>
    </>
  );
}

function MoveBody({ move, model }: { move: PlanMove; model: PlanModel }) {
  return (
    <div className="space-y-5">
      <dl className="space-y-3">
        <Point label={copy.next.how} strong>{move.how}</Point>
        <Point label={copy.next.why}>{move.why}</Point>
      </dl>
      {move.peer && <PeerVideo peer={move.peer} yours={model.find(move.peer.yourVideoIds[0])} />}
      {move.evidence.length > 0 && (
        <div>
          <p className="mb-1 text-ui-sm text-st-fg-3">{copy.next.proof}</p>
          <EvidenceList items={move.evidence} model={model} />
        </div>
      )}
    </div>
  );
}

/** Two briefs for the same video. They are instructions, so no image stands next to them. */
function TestBriefs({ test }: { test: PlanTest }) {
  return (
    <Section title={copy.test.title} info={test.text}>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {test.current && <Point label={copy.test.current} strong>{test.current}</Point>}
        {test.next && <Point label={copy.test.next} strong>{test.next}</Point>}
      </dl>
    </Section>
  );
}
