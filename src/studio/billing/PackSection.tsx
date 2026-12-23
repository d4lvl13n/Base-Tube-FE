import React, { useId } from 'react';
import { formatPlanMoney } from '../../utils/money';
import { startStudioAuth, STUDIO_SIGN_UP_PATH } from '../../utils/studioAuth';
import { billing } from '../copy/billing';
import { Button, ButtonLink } from '../ui';
import { PackChoices } from './PackChoices';
import { PRICING_PATH } from './PlanButton';
import type { Checkout } from './useCheckout';
import { usePacks } from './usePacks';

/** The second, smaller choice of the pricing page: credits paid once. */
export function PackSection({ signedIn, perThumbnail, checkout }: { signedIn: boolean; perThumbnail: number | null; checkout: Checkout }) {
  const title = useId();
  const packs = usePacks();
  const { selected } = packs;
  const label = selected ? billing.packs.buy(selected.credits, formatPlanMoney(selected.priceCents, selected.currency)) : null;
  return (
    <section aria-labelledby={title}>
      <h2 id={title} className="text-title font-semibold text-st-fg">{billing.pricing.packs}</h2>
      <p className="mt-1 text-ui-sm text-st-fg-2">{billing.pricing.packsNote}</p>
      <div role="radiogroup" aria-labelledby={title} className="mt-4 grid gap-2 xl:grid-cols-3">
        <PackChoices name={title} packs={packs} picked={selected?.id ?? null} onPick={packs.select} perThumbnail={perThumbnail} disabled={checkout.opening !== null} />
      </div>
      {selected && label && (
        <div className="mt-4">
          {signedIn ? (
            <Button className="w-full sm:w-auto" loading={checkout.opening === `pack:${selected.id}`} disabled={checkout.opening !== null} onClick={() => void checkout.buyPack(selected.id)}>
              {label}
            </Button>
          ) : (
            // A visitor creates a free account first, then comes back here.
            <ButtonLink className="w-full sm:w-auto" to={STUDIO_SIGN_UP_PATH} onClick={() => startStudioAuth('sign-up', PRICING_PATH)}>{label}</ButtonLink>
          )}
        </div>
      )}
    </section>
  );
}
