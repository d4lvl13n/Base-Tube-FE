import React from 'react';
import type { InsightsNicheComparison, InsightsNicheReference } from '../../../../types/insights';
import { hubAnalytics } from '../../../copy/hubAnalytics';
import { Panel, YouTubeLogo } from '../../../ui';
import { TitleWithInfo } from '../parts';

const words = hubAnalytics.insights;

export interface SimilarChannelsProps {
  comparison?: InsightsNicheComparison;
  reference?: InsightsNicheReference;
  /** Why there is no comparison this time. */
  missing?: string;
}

/**
 * What similar channels on YouTube do, next to what this one does. Habits, never their figures:
 * the typical views of strangers say nothing useful to a channel that starts.
 */
export function SimilarChannels({ comparison, reference, missing }: SimilarChannelsProps) {
  const lists = comparison
    ? ([[words.tryNext, comparison.tryNext], [words.theyDo, comparison.theyDo], [words.youDo, comparison.youDo]] as const).filter(([, items]) => items.length > 0)
    : [];
  if (!lists.length && !missing) return null;
  const info = lists.length > 0 && reference && (
    <div className="space-y-2">
      {reference.query && <p>{words.foundWith(reference.query)}</p>}
      <p>{reference.disclaimer}</p>
    </div>
  );
  return (
    <Panel title={<TitleWithInfo leading={<YouTubeLogo className="mr-0.5 h-3.5 w-auto" />} title={words.similar}>{info}</TitleWithInfo>}>
      {lists.length > 0 ? (
        <div className="space-y-5">
          {lists.map(([name, items]) => (
            <div key={name}>
              <h3 className="text-ui-sm text-st-fg-2">{name}</h3>
              <ul className="mt-1 space-y-1.5">{items.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          ))}
        </div>
      ) : <p className="text-st-fg-2">{missing}</p>}
    </Panel>
  );
}
