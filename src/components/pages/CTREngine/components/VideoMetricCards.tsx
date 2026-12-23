import React from 'react';
import { MeasureList } from '../../../../studio/plan/MeasureList';
import type { PerVideoMetricsV21 } from '../../../../types/ctr';

export { availabilityWording, formatCoverage, formatMetricCount, formatMetricDuration, formatViewWindow } from '../../../../studio/plan/metrics';

export interface VideoMetricCardsProps {
  metrics: PerVideoMetricsV21;
}

/** The private measures of one video, for the place that already shows its title and image. */
export const VideoMetricCards: React.FC<VideoMetricCardsProps> = ({ metrics }) => <MeasureList metrics={metrics} />;

export default VideoMetricCards;
