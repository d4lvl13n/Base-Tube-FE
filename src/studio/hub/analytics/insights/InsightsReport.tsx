import React from 'react';
import type { ChannelInsightsV3 } from '../../../../types/insights';
import { hubAnalytics } from '../../../copy/hubAnalytics';
import { Notice } from '../../../ui';
import { Guesses, Tests } from './Guesses';
import { Fixes, VideoNotes, WeakPoints } from './Packaging';
import { SimilarChannels } from './SimilarChannels';

const words = hubAnalytics.insights;

/** What to fix first, then what it rests on. A part that could not be written is named, never left out in silence. */
export function InsightsReport({ insights, onOpenVideo }: { insights: ChannelInsightsV3; onOpenVideo: (id: string) => void }) {
  const { packaging, hypotheses, experiments, partial, fallback, dataMode } = insights;
  return (
    <>
      {fallback && <Notice className="mb-6" role="status">{words.incomplete}</Notice>}
      {!fallback && partial?.includes('packaging') && <Notice className="mb-6" role="status">{words.noPackaging}</Notice>}
      {packaging && (
        <div className="mb-8">
          {packaging.headline && <h2 className="text-heading font-semibold">{packaging.headline}</h2>}
          {packaging.positioning && <p className="mt-2 text-st-fg-2">{packaging.positioning}</p>}
        </div>
      )}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-3 empty:hidden">
          {packaging && packaging.fixes.length > 0 && <Fixes fixes={packaging.fixes} />}
          {packaging && packaging.gaps.length > 0 && <WeakPoints packaging={packaging} onOpenVideo={onOpenVideo} />}
          {experiments.length > 0 && <Tests tests={experiments} />}
        </div>
        <div className="space-y-3 empty:hidden">
          <SimilarChannels
            comparison={packaging?.nicheComparison}
            reference={insights.nicheReference}
            missing={insights.nicheUnavailable?.reason ?? (partial?.includes('nicheReference') ? words.noSimilar : undefined)}
          />
          {hypotheses.length > 0 && <Guesses guesses={hypotheses} unsure={dataMode === 'thin'} />}
          {packaging && packaging.perVideo.length > 0 && <VideoNotes notes={packaging.perVideo} onOpenVideo={onOpenVideo} />}
        </div>
      </div>
      {/* Only when the views are too few: guesses can also be missing because writing them failed. */}
      {dataMode === 'insufficient' && <p className="mt-6 text-ui-sm text-st-fg-2">{words.fewViews}</p>}
    </>
  );
}
