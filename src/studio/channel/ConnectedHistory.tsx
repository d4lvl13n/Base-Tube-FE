import React from 'react';
import type { ConnectedAuditAnalysis } from '../../types/connectedChannelAudit';
import { channel as copy } from '../copy/channel';
import { formatDay } from '../plan/format';
import { Point } from '../plan/Section';
import { Disclosure } from '../ui';
import { listed } from './format';

const words = copy.numbers;

/** What changed since the last audit made with the creator's own numbers. */
export function ConnectedHistory({ history }: { history: NonNullable<ConnectedAuditAnalysis['history']> }) {
  const tests = history.previousTests ?? [];
  return (
    <Disclosure summary={words.since}>
      <div className="space-y-4 text-ui text-st-fg-2">
        <p>{words.before(formatDay(history.previousWindow.start), formatDay(history.previousWindow.end))}</p>
        {history.reasons.length > 0 && <ul className="list-disc space-y-1 pl-5">{history.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
        <dl className="space-y-3 empty:hidden">
          {history.previousProposals.map((proposal) => (
            <Point key={proposal.id} label={words.suggestedBefore}>
              <span className="block font-medium text-st-fg">{proposal.title}</span>{proposal.change}
            </Point>
          ))}
          {tests.map((test) => (
            <Point key={test.proposalKey} label={words.testBefore}>
              {listed([words.tests[test.status], test.result ? words.results[test.result] : '', test.winner ?? '', formatDay(test.updatedAt)])}
            </Point>
          ))}
        </dl>
        {tests.length > 0 && <p className="text-ui-sm">{words.testsCarry}</p>}
      </div>
    </Disclosure>
  );
}
