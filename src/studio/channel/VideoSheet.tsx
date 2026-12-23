import React from 'react';
import { ExternalLink } from 'lucide-react';
import { VideoMetricCards } from '../../components/pages/CTREngine/components/VideoMetricCards';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { isPerVideoMetricsV21 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { cleanFact, formatCount, isShort, youtubeUrl } from '../plan/format';
import type { PlanVideo } from '../plan/readNumbers';
import { Point } from '../plan/Section';
import { Button, buttonClass, Sheet, Thumb } from '../ui';
import { OldMetrics } from './OldMetrics';
import { readRemakes } from './readRemakes';
import { useReport } from './ReportContext';
import { VideoCoverage } from './VideoCoverage';

/** Everything the audit knows about one video, with its thumbnail as large as it gets. */
export function VideoSheet({ video, onClose }: { video?: PlanVideo; onClose: () => void }) {
  return (
    <Sheet open={Boolean(video)} onOpenChange={(open) => { if (!open) onClose(); }} size="lg" className="[overflow-wrap:anywhere]" title={video?.title ?? ''}>
      {video && <VideoDetails video={video} />}
    </Sheet>
  );
}

function VideoDetails({ video }: { video: PlanVideo }) {
  const { audit } = useReport();
  const { metrics } = video;
  return (
    <div className="space-y-6">
      <Thumb src={video.thumbnailUrl} alt={video.title} fit={isShort(video) ? 'contain' : 'cover'} eager />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ui tabular-nums text-st-fg-2">{copy.video.views(formatCount(video.views))}</p>
        <a href={youtubeUrl(video)} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: 'sm' })}>{copy.report.watch}<ExternalLink aria-hidden="true" /></a>
      </div>
      <Suggestion video={video} />
      <dl className="space-y-5 empty:hidden">
        {video.observed?.length > 0 && (
          <Point label={copy.video.seen}><ul className="space-y-1">{video.observed.map((fact) => <li key={fact}>{cleanFact(fact)}</li>)}</ul></Point>
        )}
        {!audit.publicReview && video.hypothesis && <Point label={copy.video.guess}>{video.hypothesis}</Point>}
        <VideoCoverage videoId={video.videoId} />
      </dl>
      {metrics && (
        <section>
          <h3 className="mb-3 text-title font-semibold text-st-fg">{copy.video.analytics}</h3>
          {isPerVideoMetricsV21(metrics) ? <VideoMetricCards metrics={metrics} /> : <OldMetrics metrics={metrics} />}
        </section>
      )}
    </div>
  );
}

/** The new thumbnail suggested for this video, startable from here. */
function Suggestion({ video }: { video: PlanVideo }) {
  const { audit, create } = useReport();
  const remake = readRemakes(audit).remakes.find((row) => row.videoIds.includes(video.videoId));
  if (!remake) return null;
  return (
    <section className="rounded-xl bg-st-fill p-4">
      <h3 className="text-ui font-medium text-st-fg">{remake.title}</h3>
      <p className="mt-1 text-ui text-st-fg-2">{remake.change}</p>
      <Button variant="primary" className="mt-4" loading={create.busy === remake.key} disabled={Boolean(create.busy)} onClick={() => void create.start(remake, video.videoId, video.title)}>
        {copy.remakes.create}
      </Button>
      {create.failure?.key === remake.key && <p role="alert" className="mt-2 text-ui-sm text-st-danger-fg"><StudioErrorText error={create.failure.error} /></p>}
    </section>
  );
}
