import React from 'react';
import type { DailyUploads } from '../../../api/apiKeys';
import { hubApi } from '../../copy/hubApi';
import { Figure, Figures, Panel } from '../../ui';

const words = hubApi.today;

/** How many more videos the account can add today, from the site and the API together. */
export function Today({ uploads: { used, limit, resetsAt } }: { uploads: DailyUploads }) {
  const when = new Date(resetsAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return (
    <Panel>
      <Figures><Figure label={words.title} info={words.info} value={words.used(used, limit)} detail={words.resets(when)} /></Figures>
    </Panel>
  );
}
