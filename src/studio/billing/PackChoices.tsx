import React from 'react';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { formatPlanMoney } from '../../utils/money';
import { billing } from '../copy/billing';
import { LoadError, Skeleton } from '../ui';
import { Choice } from './Choice';
import { bestValuePackId, packTooSmall } from './packs';
import { thumbnailsFrom } from './plans';
import type { Packs } from './usePacks';

export interface PackChoicesProps {
  /** The group of radio buttons these belong to. */
  name: string;
  packs: Packs;
  /** The pack that is picked, unless something else in the group is. */
  picked: string | null;
  onPick: (id: string) => void;
  /** Credits one new thumbnail costs; null while unknown. */
  perThumbnail: number | null;
  /** The action to pay for: a pack that would not be enough says so. */
  needed?: number | null;
  available?: number | null;
  disabled?: boolean;
}

/** The credit packs, as choices of a group: credits, what they make, price. */
export function PackChoices({ name, packs: { packs, loading, error, reload }, picked, onPick, perThumbnail, needed, available = null, disabled }: PackChoicesProps) {
  if (error) return (
    <LoadError onRetry={reload} className="col-span-full">
      {error.message}
      <TechnicalErrorDetail detail={error.technical} className="text-st-fg-3" />
    </LoadError>
  );
  if (loading) return (
    <div role="status" aria-label={billing.packs.loading} className="contents">
      {[0, 1, 2].map((row) => <Skeleton key={row} className="h-16 rounded-xl" />)}
    </div>
  );
  if (!packs.length) return <p className="col-span-full text-ui-sm text-st-fg-2">{billing.packs.none}</p>;
  const best = packs.length > 1 ? bestValuePackId(packs) : null;
  return (
    <>
      {packs.map((pack) => {
        const makes = thumbnailsFrom(pack.credits, perThumbnail);
        return (
          <Choice
            key={pack.id}
            name={name}
            checked={pack.id === picked}
            onSelect={() => onPick(pack.id)}
            disabled={disabled}
            title={billing.credits(pack.credits)}
            note={packTooSmall(pack, available, needed) ? billing.packs.tooSmall : pack.id === best ? billing.packs.bestValue : undefined}
            detail={makes === null ? undefined : billing.upTo(makes)}
            price={formatPlanMoney(pack.priceCents, pack.currency)}
          />
        );
      })}
    </>
  );
}
