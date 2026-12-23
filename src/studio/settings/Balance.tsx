import React, { useState } from 'react';
import { BuyCreditsModal } from '../../components/pages/CTREngine/components/BuyCreditsModal';
import { useStudioBalanceLoadFailure } from '../../hooks/useStudioBalance';
import type { CreditInfo } from '../../types/ctr';
import type { MySubscription } from '../../types/subscription';
import { planCredits as text } from '../copy/settings';
import { Button, cn, InfoTip, LoadError, Row, Rows, Skeleton } from '../ui';
import { creditSources } from './planText';

/** The balance, large, with the button that adds to it; then where it comes from. */
export function Balance({ credits, me }: { credits: CreditInfo | null; me: MySubscription | undefined }) {
  const [buying, setBuying] = useState(false);
  const failure = useStudioBalanceLoadFailure();
  const sources = me && credits ? creditSources(me) : [];
  const held = credits?.reserved ?? 0;
  // Packs alone only repeat the balance.
  const detail = held > 0 || sources.length > 1 || sources.some((source) => source.until);
  return (
    <section>
      <div className={cn('flex flex-wrap justify-between gap-x-6 gap-y-4', credits ? 'items-end' : 'items-center')}>
        {credits ? (
          <p className="text-ui text-st-fg-2">
            <span className="text-hero font-semibold tabular-nums text-st-fg">{credits.available.toLocaleString('en-US')}</span>{' '}
            <span className="ml-1">{text.unit(credits.available)}</span>
          </p>
        ) : failure.failed ? (
          <LoadError className="min-w-64 flex-1" onRetry={failure.retry} retrying={failure.retrying}>{text.balanceFailed}</LoadError>
        ) : (
          <div role="status" aria-label={text.loading}><Skeleton className="h-10 w-40" /></div>
        )}
        <Button variant="primary" onClick={() => setBuying(true)}>{text.buy}</Button>
      </div>
      {detail && (
        <Rows className="mt-6">
          {sources.map(({ label, amount, until }) => (
            <Row key={`${label}-${until}`} label={label}>
              {until && <span className="mr-3 font-normal text-st-fg-3">{text.until(until)}</span>}
              {amount.toLocaleString('en-US')}
            </Row>
          ))}
          {held > 0 && (
            <Row label={<span className="flex items-center gap-1.5">{text.held}<InfoTip label={text.held}>{text.heldInfo}</InfoTip></span>}>{held.toLocaleString('en-US')}</Row>
          )}
        </Rows>
      )}
      <BuyCreditsModal isOpen={buying} onClose={() => setBuying(false)} />
    </section>
  );
}
