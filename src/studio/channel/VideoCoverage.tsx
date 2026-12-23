import React from 'react';
import { channel as copy } from '../copy/channel';
import { Point } from '../plan/Section';
import { day, listed } from './format';
import { useReport } from './ReportContext';

const words = copy.video;

/** What was read on this video and what was not, and whether its thumbnail changed since the last audit. */
export function VideoCoverage({ videoId }: { videoId: string }) {
  const { audit } = useReport();
  const review = audit.publicReview;
  const assessment = review?.videoAssessments?.find((row) => row.videoId === videoId);
  const snapshot = audit.publicResearch?.thumbnailSnapshots?.find((row) => row.videoId === videoId);
  const fine = !assessment && review?.noIssueVideoIds?.includes(videoId);
  if (!assessment && !snapshot && !fine) return null;
  return (
    <Point label={words.checked}>
      {fine && <p>{words.noProblem}</p>}
      {assessment && (
        <>
          <p>{assessment.summary}</p>
          <p>{words.read(listed(assessment.checked.map((source) => words.sources[source])))}</p>
          {assessment.notChecked.length > 0 && (
            <p>{words.notRead(listed(assessment.notChecked.map((row) => `${words.sources[row.source]} (${words.reasons[row.reason]})`)))}</p>
          )}
        </>
      )}
      {snapshot && <p>{words.imageRead(day(snapshot.fetchedAt), snapshot.width, snapshot.height)}</p>}
      {snapshot?.comparison.status === 'changed' && <p className="text-st-fg">{words.changed}</p>}
    </Point>
  );
}
