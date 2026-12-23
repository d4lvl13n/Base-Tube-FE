import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { Point } from '../plan/Section';
import { Sheet } from '../ui';
import { ChangesSince } from './ChangesSince';
import { day, listed } from './format';

const words = copy.about;

/** What the report rests on, what it cannot tell, and what changed since the last one. */
export function AboutSheet({ audit, open, onOpenChange }: { audit: ChannelPackagingAuditV2; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { publicReview: review, publicResearch: research, swipeFile } = audit;
  const searches = research?.queries ?? swipeFile?.searchQueries ?? [];
  const limits = Array.from(new Set([...(research?.limitations ?? []), ...(review?.limitations ?? [])]));
  const interest = research?.publicMomentum;
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={words.title}>
      <dl className="space-y-6">
        {review?.goal && (
          <Point label={review.goal.source === 'creator' ? words.goal : words.assumedGoal} strong>
            {review.goal.text}
            {review.goal.source !== 'creator' && <span className="mt-1 block text-st-fg-2">{words.assumedInfo}</span>}
          </Point>
        )}
        <Point label={words.read}>{words.videos(audit.perVideo?.length ?? 0, day(research?.asOf))}</Point>
        {searches.length > 0 && <Point label={words.searches}>{listed(searches.map((query) => `“${query}”`))}</Point>}
        {interest && <Point label={words.interest}><p className="text-st-fg">{words.interests[interest.status]}</p><p>{interest.reason}</p></Point>}
        {limits.length > 0 && <Point label={words.limits}><ul className="space-y-1.5">{limits.map((limit) => <li key={limit}>{limit}</li>)}</ul></Point>}
        {review?.recommendationHistory && <ChangesSince history={review.recommendationHistory} />}
      </dl>
    </Sheet>
  );
}
