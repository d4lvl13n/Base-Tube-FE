import React from 'react';
import type { ActionAssessment } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { Point } from '../plan/Section';
import { useReport } from './ReportContext';

const words = copy.details;

/** Whether it is worth doing now, on which video, what is still unknown, and what it takes. */
export function Timing({ assessment }: { assessment: ActionAssessment }) {
  const { titleOf } = useReport();
  const { packaging, opportunity, effort } = assessment;
  return (
    <>
      <Point label={words.packaging[packaging.status]}>{packaging.reason}</Point>
      <Point label={words.whyNow}>
        <p>{opportunity.rationale}</p>
        {opportunity.selection.map((row) => (
          <div key={row.videoId} className="mt-2">
            <p className="font-medium text-st-fg">{titleOf(row.videoId)}</p>
            <p>{row.whyVideo}</p>
            <p>{row.whyNow}</p>
            {row.missingInformation.length > 0 && <p>{words.missing}: {row.missingInformation.join(', ')}</p>}
          </div>
        ))}
      </Point>
      <Point label={words.effort}>
        <p>{words.efforts[effort.level]}. {effort.reason}</p>
        {effort.requiredSource && <p>{effort.requiredSource}</p>}
      </Point>
      <Point label={words.decide}>{assessment.decisionRule}</Point>
    </>
  );
}
