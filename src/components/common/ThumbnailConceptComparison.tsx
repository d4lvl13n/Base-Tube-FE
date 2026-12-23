import React from 'react';
import { Check } from 'lucide-react';
import type { ThumbnailAudit } from '../../types/ctr';
import { type ComparisonOptions, useComparison } from '../../studio/compose/useComparison';
import { editor } from '../../studio/copy/editor';
import { Button, Disclosure, InfoTip, Notice, Price, Thumb } from '../../studio/ui';

export type { ComparisonConcept } from '../../studio/compose/useComparison';

const text = editor.comparison;

/** Several thumbnails side by side, with what an AI audience says of each. */
export function ThumbnailConceptComparison(props: ComparisonOptions) {
  const { candidates, compare, busy, error, access, allowed, pending, total, remaining, shared } = useComparison(props);
  const quota = access?.mode === 'quota';
  return (
    <section aria-label={text.title} className="my-5 rounded-2xl bg-st-raised p-4 text-ui text-st-fg sm:p-5">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-1.5 text-title font-semibold">{text.title}<InfoTip label={text.title}>{text.info}</InfoTip></h3>
        {pending > 0 || busy ? (
          <Button loading={busy} disabled={Boolean(access) && !allowed} onClick={() => void compare()}>
            {busy ? text.running : !access ? text.loadAccess : <>{text.run(pending)}<Price credits={total} /></>}
          </Button>
        ) : (
          <p role="status" className="flex items-center gap-1.5 text-ui-sm text-st-fg-2"><Check aria-hidden="true" className="size-4" />{text.done}</p>
        )}
      </div>
      {quota && pending > 0 && <p className="mt-2 text-ui-sm text-st-fg-2">{text.allowance(pending, remaining === -1 ? text.unlimited : String(remaining))}</p>}
      {access && !allowed && pending > 0 && !busy && <p role="status" className="mt-2 text-ui-sm text-st-warning-fg">{access.mode === 'credits' && total === undefined ? text.noPrice : text.notEnough}</p>}
      {error && <Notice tone="danger" className="mt-3">{error}</Notice>}
      <ul className="mt-4 grid gap-x-3 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
        {candidates.map(({ id, imageUrl, name, audit, failure }) => (
          <li key={id} className="min-w-0">
            <Thumb src={imageUrl} alt={name} fit="contain" />
            <div className="mt-2 flex items-start justify-between gap-3">
              <h4 className="min-w-0 break-words text-ui-sm font-medium">{name}</h4>
              {audit && <span className="shrink-0 text-ui-sm font-semibold tabular-nums">{text.score(audit.overallScore.toFixed(1))}</span>}
            </div>
            {audit ? <Opinion audit={audit} confidence={!shared} /> : failure && <p className="mt-1 text-ui-sm text-st-danger-fg">{failure}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Opinion({ audit, confidence }: { audit: ThumbnailAudit; confidence: boolean }) {
  const lines = [[text.strength, audit.strengths?.[0]], [text.weakness, audit.weaknesses?.[0]], [text.suggestion, audit.suggestions?.[0]]].filter(([, value]) => value);
  const votes = audit.personaVotes?.votes ?? [];
  return (
    <div className="mt-1 text-ui-sm">
      {confidence && audit.confidence && <p className="text-st-fg-3">{text.confidence(audit.confidence)}</p>}
      <dl className="mt-2 space-y-2">
        {lines.map(([label, value]) => <div key={label}><dt className="text-st-fg-3">{label}</dt><dd className="text-st-fg-2">{value}</dd></div>)}
      </dl>
      <Disclosure summary={text.opinions} className="mt-1">
        {votes.length ? (
          <ul className="space-y-3">
            {votes.map((vote, index) => <li key={index}><p className="font-medium text-st-fg">{vote.personaName} {vote.wouldClick ? text.clicks : text.skips}</p><p className="text-st-fg-2">{vote.reasoning}</p></li>)}
          </ul>
        ) : <p className="text-st-fg-2">{text.noOpinions}</p>}
      </Disclosure>
    </div>
  );
}
