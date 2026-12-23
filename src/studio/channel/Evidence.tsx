import React from 'react';
import { channel as copy } from '../copy/channel';
import { cleanFact } from '../plan/format';
import { useReport } from './ReportContext';

export interface EvidenceProps {
  seen: { videoId: string; observationIndex: number }[];
  quotes?: { source: keyof typeof copy.details.sources; quote: string }[];
}

/** What was read, word for word, and on which video. */
export function Evidence({ seen, quotes = [] }: EvidenceProps) {
  const { find, openVideo } = useReport();
  return (
    <ul className="space-y-2">
      {seen.map(({ videoId, observationIndex }, index) => {
        const video = find(videoId);
        const fact = video?.observed?.[observationIndex];
        return video && fact ? (
          <li key={`${videoId}-${index}`}>
            <span className="block">{cleanFact(fact)}</span>
            <button type="button" className="text-left text-ui-sm text-st-fg-3 underline decoration-st-line-strong underline-offset-4 hover:text-st-fg" onClick={() => openVideo(videoId)}>
              {video.title}
            </button>
          </li>
        ) : null;
      })}
      {quotes.map((item, index) => (
        <li key={index}>
          <span className="block">“{item.quote}”</span>
          <span className="text-ui-sm text-st-fg-3">{copy.details.sources[item.source]}</span>
        </li>
      ))}
    </ul>
  );
}
