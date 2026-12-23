import React from 'react';
import { isPerVideoMetricsV21, type ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { hasVideoMetrics, PlanVideos, VideoMetricsTable } from '../plan';
import { useReport } from './ReportContext';
import { SourceNotice } from './SourceNotice';
import { ToKeep } from './ToKeep';
import { VideoGrid } from './VideoGrid';

/** What the videos show, what to keep, and every video of the audit one click away. */
export function VideosTab({ audit, onImport }: { audit: ChannelPackagingAuditV2; onImport: () => void }) {
  const { openVideo } = useReport();
  const videos = audit.perVideo ?? [];
  const measured = hasVideoMetrics(videos);
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-6 empty:hidden">
        <SourceNotice audit={audit} measured={measured} onImport={onImport} />
        {measured && <VideoMetricsTable videos={videos} onOpenVideo={openVideo} />}
      </div>
      <PlanVideos audit={audit} />
      <VideoGrid
        title={measured ? copy.videos.unmeasured : copy.videos.all}
        videos={videos.filter((video) => !isPerVideoMetricsV21(video.metrics))}
        queue={audit.reviewQueue}
      />
      <ToKeep audit={audit} />
    </div>
  );
}
