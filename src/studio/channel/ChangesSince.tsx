import React from 'react';
import type { RecommendationHistory } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { Point } from '../plan/Section';
import { day, listed } from './format';

const words = copy.about;

/** The suggestions of the previous audit and what became of each. */
export function ChangesSince({ history }: { history: RecommendationHistory }) {
  return (
    <Point label={words.changes(day(history.previousAsOf))}>
      <p>{history.reused ? words.sameEvidence : history.reasons.length > 0 && words.changedBecause(listed(history.reasons.map((reason) => words.reasons[reason])))}</p>
      <ul className="mt-3 space-y-3">
        {history.entries.map((entry, index) => (
          <li key={index}>
            <p className="font-medium text-st-fg">{entry.previous.title}</p>
            <p>{words.status[entry.status]}. {entry.explanation}</p>
            <p>{words.before}: {'change' in entry.previous ? entry.previous.change : entry.previous.instruction}</p>
          </li>
        ))}
      </ul>
    </Point>
  );
}
