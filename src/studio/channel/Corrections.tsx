import React from 'react';
import { ExternalLink } from 'lucide-react';
import { channel as copy } from '../copy/channel';
import { isShort, youtubeUrl } from '../plan/format';
import { Point, Section, ShortList } from '../plan/Section';
import { buttonClass, Disclosure, Thumb } from '../ui';
import { Evidence } from './Evidence';
import type { Correction } from './readRemakes';
import { useReport } from './ReportContext';
import { Timing } from './Timing';

/** What to correct on YouTube itself: no image to make. */
export function Corrections({ corrections }: { corrections: Correction[] }) {
  if (!corrections.length) return null;
  return (
    <Section title={copy.corrections.title}>
      <ShortList limit={3} className="space-y-8">
        {corrections.map((row) => <li key={row.key}><CorrectionRow correction={row} /></li>)}
      </ShortList>
    </Section>
  );
}

function CorrectionRow({ correction: { title, change, why, videoIds, decision, task } }: { correction: Correction }) {
  const { find, openVideo } = useReport();
  const video = videoIds.map((id) => find(id)).find(Boolean);
  const source = decision ?? task;
  const assessment = source?.actionAssessment;
  return (
    <article className="flex flex-col gap-x-5 gap-y-3 sm:flex-row">
      {video && (
        <button type="button" aria-label={copy.report.openVideo(video.title)} onClick={() => openVideo(video.videoId)} className="w-40 shrink-0 self-start rounded-lg">
          <Thumb src={video.thumbnailUrl} alt={video.title} fit={isShort(video) ? 'contain' : 'cover'} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="text-ui font-medium text-st-fg">{title}</h3>
        <p className="mt-1 text-ui text-st-fg-2">{change}</p>
        {video && (
          <a href={youtubeUrl(video)} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: 'sm' }, 'mt-3')}>
            {copy.report.openOnYouTube}<ExternalLink aria-hidden="true" />
          </a>
        )}
        <Disclosure summary={copy.corrections.why} className="mt-2">
          <dl className="space-y-5">
            {why && <Point label={copy.details.problem}>{why}</Point>}
            {source && (source.evidence.length > 0 || Boolean(source.metadataEvidence?.length)) && (
              <Point label={copy.details.read}><Evidence seen={source.evidence} quotes={source.metadataEvidence} /></Point>
            )}
            {assessment && <Timing assessment={assessment} />}
            {task?.completionCheck && <Point label={copy.corrections.done}>{task.completionCheck}</Point>}
          </dl>
        </Disclosure>
      </div>
    </article>
  );
}
