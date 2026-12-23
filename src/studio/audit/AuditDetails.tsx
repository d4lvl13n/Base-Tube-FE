import React, { useState } from 'react';
import type { PersonaVotes, ThumbnailAudit } from '../../types/ctr';
import { audit as copy } from '../copy/audit';
import { common } from '../copy/common';
import { Button, cn } from '../ui';
import { pairFixes } from './verdict';

const COLUMNS = 'grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-x-10 gap-y-4';

/** Under the result: what works, the problems no fix speaks of, and what the simulated viewers say. */
export function AuditDetails({ audit }: { audit: ThumbnailAudit }) {
  const strengths = audit.strengths ?? [];
  const { problems } = pairFixes(audit.suggestions ?? [], audit.weaknesses ?? []);
  const opinions = audit.personaVotes;
  if (!strengths.length && !problems.length && !opinions) return null;
  return (
    <div className="space-y-10 break-words">
      <Findings title={copy.result.problems} items={problems} />
      <Findings title={copy.result.strengths} items={strengths} />
      {opinions && <AudienceOpinions opinions={opinions} />}
    </div>
  );
}

function Findings({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-title font-semibold text-st-fg">{title}</h2>
      <ul className={cn(COLUMNS, 'text-ui text-st-fg-2')}>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </section>
  );
}

const FIRST = 6;

/** Opinions of viewers played by AI: said as such in the open, never as a result. */
export function AudienceOpinions({ opinions: { votes, expected = votes.length } }: { opinions: PersonaVotes }) {
  const [all, setAll] = useState(false);
  const yes = votes.filter((vote) => vote.wouldClick).length;
  const shown = all ? votes : votes.slice(0, FIRST);
  if (!expected) return null;
  return (
    <section aria-label={copy.opinions.title}>
      <header className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="text-title font-semibold text-st-fg">{copy.opinions.title}</h2>
        {votes.length > 0 && <span className="text-ui text-st-fg">{copy.opinions.would(yes, votes.length)}</span>}
        <span className="text-ui-sm text-st-fg-3">{copy.opinions.source}</span>
      </header>
      {votes.length < expected && <p role="status" className={cn('text-ui-sm text-st-warning-fg', votes.length > 0 && 'mb-4')}>{copy.opinions.partial(votes.length, expected)}</p>}
      <ul className={COLUMNS}>
        {shown.map((vote, index) => (
          <li key={index}>
            <p className="flex items-baseline justify-between gap-4 text-ui font-medium text-st-fg">
              {vote.personaName}
              <span className={cn('shrink-0 text-ui-sm', vote.wouldClick ? 'text-st-success-fg' : 'text-st-fg-3')}>{vote.wouldClick ? copy.opinions.yes : copy.opinions.no}</span>
            </p>
            {vote.personaDescription && <p className="mt-0.5 text-ui-sm text-st-fg-3">{vote.personaDescription}</p>}
            <p className="mt-1 text-ui-sm text-st-fg-2">{vote.reasoning}</p>
          </li>
        ))}
      </ul>
      {votes.length > shown.length && <Button variant="ghost" size="sm" className="-ml-2.5 mt-3" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </section>
  );
}
