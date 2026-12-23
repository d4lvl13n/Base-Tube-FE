import React from 'react';
import type { HookCheck, PublicDecision } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { Point } from '../plan/Section';
import { Thumb } from '../ui';
import { Evidence } from './Evidence';
import type { Remake } from './readRemakes';
import { useReport } from './ReportContext';
import { Timing } from './Timing';

const words = copy.details;

/** Why this suggestion was made, how sure it is, and everything needed to make and test it. */
export function RemakeDetails({ remake: { decision, experiment } }: { remake: Remake }) {
  const { audit } = useReport();
  if (!decision) {
    return (
      <dl className="space-y-5">
        {experiment.hypothesis && <Point label={words.guess}>{experiment.hypothesis}</Point>}
        {experiment.variantBrief.title && <Point label={words.titles} strong>{experiment.variantBrief.title}</Point>}
        {experiment.method && <Point label={words.test}>{experiment.method}</Point>}
      </dl>
    );
  }
  const checks = (audit.publicReview?.hookChecks ?? []).filter((check) => check.decisionId === decision.id);
  return (
    <dl className="space-y-5">
      <Point label={decision.category && !decision.actionAssessment ? words.categories[decision.category] : words.problem}>{decision.possibleIssue}</Point>
      <Point label={words.seen}><Evidence seen={decision.evidence} quotes={decision.metadataEvidence} /></Point>
      {decision.actionAssessment
        ? <Timing assessment={decision.actionAssessment} />
        : decision.whyPriority && <Point label={words.whyNow}>{decision.whyPriority}</Point>}
      <Titles decision={decision} />
      {decision.visualPlan && <VisualPlan plan={decision.visualPlan} />}
      {checks.length > 0 && <Point label={words.wording}><Wording checks={checks} /></Point>}
      {Boolean(decision.referenceLessons?.length) && <Lessons lessons={decision.referenceLessons} />}
      {experiment.method && <Point label={words.test}>{experiment.method}</Point>}
      <Sure decision={decision} />
    </dl>
  );
}

function Titles({ decision }: { decision: PublicDecision }) {
  const options = decision.titleOptions ?? [];
  const keep = decision.titleUnchangedReason;
  if (!options.length) return keep ? <Point label={words.keepTitle}>{keep}</Point> : null;
  return (
    <Point label={words.titles}>
      <ul className="space-y-2">
        {options.map((option) => <li key={option.title}><span className="block font-medium text-st-fg">{option.title}</span>{option.reason}</li>)}
      </ul>
      {keep && <p className="mt-2">{keep}</p>}
    </Point>
  );
}

const PARTS = Object.keys(words.planParts) as Array<keyof typeof words.planParts>;
function VisualPlan({ plan }: { plan: NonNullable<PublicDecision['visualPlan']> }) {
  return (
    <Point label={words.plan}>
      <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-1.5">
        {PARTS.map((part) => {
          const value = part === 'preserve' ? plan.preserve.join(', ') : plan[part];
          return value ? <React.Fragment key={part}><dt className="text-st-fg-3">{words.planParts[part]}</dt><dd className="text-st-fg">{value}</dd></React.Fragment> : null;
        })}
      </dl>
    </Point>
  );
}

/** How reliable the observation is, and how sure it is a problem, are two different things. */
const Sure = ({ decision }: { decision: PublicDecision }) => (
  <>
    <Point label={words.sure}>
      {decision.observationReliability && <p>{words.observation(decision.observationReliability.level)} {decision.observationReliability.reason}</p>}
      <p>{words.confidence(decision.confidence.level)} {decision.confidence.reason}</p>
    </Point>
    {decision.counterEvidence && <Point label={words.otherReading}>{decision.counterEvidence}</Point>}
  </>
);

const CHECKS = Object.keys(words.wordingChecks) as Array<keyof typeof words.wordingChecks>;
const Wording = ({ checks }: { checks: HookCheck[] }) => (
  <ul className="space-y-3">
    {checks.map((check, index) => (
      <li key={index}>
        <p className="font-medium text-st-fg">{check.text}</p>
        <ul>{CHECKS.map((name) => <li key={name}>{words.wordingChecks[name]}: {check[name].reason}</li>)}</ul>
      </li>
    ))}
  </ul>
);

function Lessons({ lessons }: { lessons: PublicDecision['referenceLessons'] }) {
  const { audit, openReference } = useReport();
  return (
    <Point label={words.learnFrom}>
      <ul className="space-y-2">
        {lessons.map(({ videoId, lesson }) => {
          const reference = audit.publicResearch?.references?.find((row) => row.videoId === videoId);
          return (
            <li key={videoId}>
              {reference ? (
                <button type="button" onClick={() => openReference(videoId)} className="group/lesson flex w-full items-center gap-3 rounded-lg text-left">
                  <Thumb src={reference.thumbnailUrl} alt="" className="w-20 shrink-0 rounded-md" />
                  <span className="min-w-0">
                    <span className="block transition-colors duration-150 group-hover/lesson:text-st-fg">{lesson}</span>
                    <span className="block truncate text-ui-sm text-st-fg-3">{reference.title}</span>
                  </span>
                </button>
              ) : lesson}
            </li>
          );
        })}
      </ul>
    </Point>
  );
}
