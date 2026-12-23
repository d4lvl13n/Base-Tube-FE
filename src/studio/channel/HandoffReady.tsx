import React from 'react';
import { channel as copy } from '../copy/channel';
import { LinkRow, Thumb } from '../ui';
import { useReport } from './ReportContext';
import type { HandoffResult } from './useHandoff';

/** The projects just made, each with what the server says to know before making images. */
export function HandoffReady({ result }: { result: HandoffResult }) {
  const { find } = useReport();
  return (
    <ul role="status" className="-mx-3 space-y-2">
      {result.projects.map((project) => {
        const review = result.review.find((row) => row.projectId === project.id);
        const notes = [review?.suggestedTitle && copy.handoff.titleToTry(review.suggestedTitle), ...(review?.warnings ?? [])].filter(Boolean);
        return (
          <li key={project.id}>
            <LinkRow
              to={`/ai-thumbnails/projects/${project.id}`}
              leading={<Thumb src={review && find(review.videoId)?.thumbnailUrl} alt="" className="w-20 shrink-0 rounded-md" />}
              title={project.name}
            />
            {notes.map((note) => <p key={note} className="pl-[6.5rem] pr-3 text-ui-sm text-st-fg-2">{note}</p>)}
          </li>
        );
      })}
    </ul>
  );
}
