import React from 'react';
import type { InsightExperiment, InsightHypothesis } from '../../../../types/insights';
import { hubAnalytics } from '../../../copy/hubAnalytics';
import { Badge, Panel } from '../../../ui';
import { TitleWithInfo } from '../parts';
import { sourceNames } from './messages';

const words = hubAnalytics.insights;

/** What the figures suggest, said as a guess. */
export const Guesses = ({ guesses, unsure }: { guesses: readonly InsightHypothesis[]; unsure: boolean }) => (
  <Panel title={<TitleWithInfo title={words.guesses}>{words.guessesInfo}</TitleWithInfo>} actions={unsure && <Badge tone="warning">{words.unsure}</Badge>}>
    <ul className="space-y-5">
      {guesses.map((guess) => {
        const sources = sourceNames(guess.basedOn);
        return (
          <li key={guess.text}>
            <p>{guess.text}</p>
            {sources.length > 0 && <p className="mt-1 text-ui-sm text-st-fg-2">{words.from(sources.join(', '))}</p>}
          </li>
        );
      })}
    </ul>
  </Panel>
);

/** Something to try on the next videos, and how to know whether it worked. */
export const Tests = ({ tests }: { tests: readonly InsightExperiment[] }) => (
  <Panel title={words.tests}>
    <ol className="space-y-5">
      {[...tests].sort((a, b) => a.priority - b.priority).map((test) => (
        <li key={`${test.priority} ${test.title}`}>
          <h3 className="font-medium">{test.title}</h3>
          {test.variantBrief && <p className="mt-1 text-st-fg-2">{test.variantBrief}</p>}
          {test.method && (
            <dl className="mt-2">
              <dt className="text-ui-sm text-st-fg-2">{words.measure}</dt>
              <dd className="mt-0.5">{test.method}</dd>
            </dl>
          )}
        </li>
      ))}
    </ol>
  </Panel>
);
