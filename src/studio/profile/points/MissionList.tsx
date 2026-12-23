import React from 'react';
import { ChevronRight, Circle, CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGrowthMissions } from '../../../hooks/useGrowth';
import type { GrowthMission, GrowthStepProgress } from '../../../types/growth';
import { profile } from '../../copy/profile';
import { LoadError, Panel, ProgressBar } from '../../ui';
import { useSignedInByEmail } from '../useAccount';
import { missionTitle, openMissions, stepName, stepPlace } from './missionRules';

const text = profile.points;

function Step({ step }: { step: GrowthStepProgress }) {
  const byEmail = useSignedInByEmail();
  const name = stepName(step);
  if (step.completed) {
    return (
      <li className="flex min-h-10 items-center gap-2.5 text-ui text-st-fg-3">
        <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-st-success-fg" />
        <span aria-hidden="true">{name}</span><span className="sr-only">{text.stepDone(name)}</span>
      </li>
    );
  }
  const place = stepPlace(step, byEmail);
  const content = <><Circle aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" /><span className="min-w-0 flex-1">{name}</span></>;
  return (
    <li>
      {place
        ? <Link to={place} className="-mx-3 flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-ui text-st-fg transition-colors duration-150 hover:bg-st-fill">{content}<ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" /></Link>
        : <span className="flex min-h-10 items-center gap-2.5 text-ui text-st-fg">{content}</span>}
    </li>
  );
}

function Mission({ mission: { missionKey, title, reward, steps } }: { mission: GrowthMission }) {
  const name = missionTitle(missionKey, title);
  const done = steps.filter(({ completed }) => completed).length;
  return (
    <Panel title={name} actions={<span className="text-ui-sm tabular-nums text-st-fg-2">{text.reward(reward.amount)}</span>} bodyClassName="pt-4">
      <ProgressBar value={steps.length ? (done / steps.length) * 100 : 0} label={text.progress(name)} />
      <ul className="mt-3">{[...steps].sort((a, b) => a.ordering - b.ordering).map((step) => <Step key={step.stepKey} step={step} />)}</ul>
    </Panel>
  );
}

/** What gives points next. Drawn only while something is left to do. */
export function MissionList() {
  const { data, isError, isFetching, refetch } = useGrowthMissions();
  if (isError && !data) return <LoadError className="mt-10" retrying={isFetching} onRetry={() => void refetch()}>{text.missionsFailed}</LoadError>;
  const missions = data?.enabled ? openMissions(data.items) : [];
  if (!missions.length) return null;
  return (
    <section aria-labelledby="missions" className="mt-10">
      <h2 id="missions" className="mb-3 text-title font-semibold text-st-fg">{text.missions}</h2>
      <div className="grid items-start gap-4 lg:grid-cols-2">{missions.map((mission) => <Mission key={mission.id} mission={mission} />)}</div>
    </section>
  );
}
