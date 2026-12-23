import React, { useId } from 'react';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { formatPlanMoney } from '../../utils/money';
import { billing } from '../copy/billing';
import { Choice } from './Choice';
import { PackChoices } from './PackChoices';
import { planPriceText, thumbnailsFrom } from './plans';
import type { BuyOptions } from './useBuyOptions';

export interface BuyChoicesProps {
  options: BuyOptions;
  perThumbnail: number | null;
  needed: number | null;
  available: number | null;
}

/** Everything that can be bought here, as one group: packs, and one monthly offer. */
export const BuyChoices = React.forwardRef<HTMLDivElement, BuyChoicesProps>(function BuyChoices({ options, perThumbnail, needed, available }, ref) {
  const name = useId();
  const { packs, offered, trial, nextPlan, upgrade, picked, pick, busy, costs } = options;
  const { dialog } = billing;
  return (
    <>
      <div ref={ref} tabIndex={-1} role="radiogroup" aria-label={dialog.group} className="grid gap-2 outline-none">
        {trial && offered && (
          <Choice
            name={name}
            checked={picked === 'trial'}
            onSelect={() => pick('trial')}
            disabled={busy}
            title={billing.trial.title(offered.name, trial.days)}
            detail={billing.trial.row(trial.credits, planPriceText(offered, 'month'), trial.days)}
          />
        )}
        <PackChoices
          name={name}
          packs={packs}
          picked={picked === 'pack' ? packs.selected?.id ?? null : null}
          onPick={(id) => { packs.select(id); pick('pack'); }}
          perThumbnail={perThumbnail}
          needed={needed}
          available={available}
          disabled={busy}
        />
        {offered && !trial && (
          <Choice
            name={name}
            checked={picked === 'plan'}
            onSelect={() => pick('plan')}
            disabled={busy}
            title={dialog.monthly(offered.creditsPerMonth)}
            detail={dialog.planMakes(offered.name, thumbnailsFrom(offered.creditsPerMonth, perThumbnail ?? costs?.conceptCredits))}
            price={formatPlanMoney(offered.prices.month.amountCents, offered.prices.month.currency)}
            per={billing.perInterval.month}
          />
        )}
        {nextPlan && (
          <Choice
            name={name}
            checked={picked === 'upgrade'}
            onSelect={() => pick('upgrade')}
            disabled={busy || Boolean(upgrade.unavailable)}
            title={billing.upgrade.to(nextPlan.name)}
            detail={upgrade.unavailable
              ? <>{upgrade.unavailable.message}<TechnicalErrorDetail detail={upgrade.unavailable.technical} className="text-st-fg-3" /></>
              : upgrade.creditsAdded ? billing.upgrade.adds(upgrade.creditsAdded, nextPlan.creditsPerMonth) : billing.creditsMonthly(nextPlan.creditsPerMonth)}
            price={upgrade.ready ? upgrade.charge ?? billing.upgrade.nothing : undefined}
            per={upgrade.charge ? billing.upgrade.now : undefined}
            after={billing.upgrade.then(planPriceText(nextPlan, options.interval))}
          />
        )}
      </div>
      <p className="mt-4 text-ui-xs text-st-fg-2">
        {costs ? billing.costs(costs.conceptCredits, costs.editCredits, costs.auditCredits) : billing.shared} {dialog.neverExpire}
      </p>
    </>
  );
});
