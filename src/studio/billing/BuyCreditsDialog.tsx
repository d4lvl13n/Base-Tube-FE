import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ManageBillingButton } from '../../components/pages/CTREngine/components/billing/ManageBillingButton';
import { currentStudioReturnPath } from '../../components/pages/CTREngine/components/billing/billingActions';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { useStudioBalance } from '../../hooks/useStudioBalance';
import { useStudioPricing } from '../../hooks/useStudioCapabilities';
import { rememberPendingPaidAction, type PendingPaidAction } from '../../utils/studioDraft';
import { billing } from '../copy/billing';
import { Button, Dialog, Notice, Skeleton, toast } from '../ui';
import { BillingProblem } from './BillingProblem';
import { BuyChoices } from './BuyChoices';
import { UpgradeOutcome } from './UpgradeButton';
import { useBuyOptions } from './useBuyOptions';

export interface BuyCreditsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** The priced action the credits did not cover, offered again once they are there. */
  pendingAction?: PendingPaidAction | null;
  /** The balance the opening page shows, used until this dialog's own read has loaded. */
  availableCredits?: number;
}

/**
 * Get more credits, in one dialog: what was being done, what covers it, one button.
 *
 * After paying on Stripe the creator comes back to the same screen, where the action is
 * offered again as its one priced button. After an upgrade in place the dialog closes and
 * that button works again. Nothing starts on its own.
 */
export function BuyCreditsDialog(props: BuyCreditsDialogProps) {
  // Every opening starts afresh, and reads nothing before the first one. The last one stays
  // mounted while it leaves.
  const [visit, setVisit] = useState({ open: props.isOpen, count: props.isOpen ? 1 : 0 });
  if (visit.open !== props.isOpen) setVisit({ open: props.isOpen, count: visit.count + (props.isOpen ? 1 : 0) });
  return visit.count ? <Visit key={visit.count} {...props} /> : null;
}

function Visit({ isOpen, onClose, pendingAction, availableCredits }: BuyCreditsDialogProps) {
  const pricing = useStudioPricing();
  const account = useStudioAccount();
  const { usageAccess } = useStudioBalance(account, account !== 'anonymous');
  const available = usageAccess?.mode === 'credits' ? usageAccess.creditInfo.available : availableCredits ?? null;
  // Read once when the dialog opens: the screen Stripe brings the creator back to.
  const [returnPath] = useState(currentStudioReturnPath);
  const remember = () => { if (returnPath) rememberPendingPaidAction(pendingAction, returnPath, available); };
  const options = useBuyOptions({ returnPath, pendingAction, availableCredits: available }, (me) => {
    // Back to the page: the action's own button works again and runs only when clicked.
    if (pendingAction) remember();
    onClose();
    toast.success(billing.upgrade.done(me.subscription?.planName ?? ''));
  });
  const choices = useRef<HTMLDivElement>(null);
  const needed = pendingAction?.credits ?? null;
  const { dialog } = billing;
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      locked={options.busy}
      initialFocus={choices}
      title={dialog.title}
      description={needed !== null ? dialog.costs(pendingAction!.label, needed, available) : available !== null ? dialog.have(available) : undefined}
      footer={<BuyFooter options={options} returnPath={returnPath} onCompare={() => { remember(); onClose(); }} />}
    >
      <BuyChoices ref={choices} options={options} perThumbnail={pricing?.ctr.generatePerConcept ?? null} needed={needed} available={available} />
    </Dialog>
  );
}

/** What went wrong, the one button, and where it leads. */
function BuyFooter({ options, returnPath, onCompare }: { options: ReturnType<typeof useBuyOptions>; returnPath?: string; onCompare: () => void }) {
  const { buy, busy, checkout, packs, picked, upgrade } = options;
  const { dialog } = billing;
  return (
    <div className="w-full space-y-3">
      {checkout.planExists && <Notice tone="warning" role="alert" action={<ManageBillingButton size="sm" returnPath={returnPath} />}>{billing.pricing.exists}</Notice>}
      {checkout.problem && <BillingProblem problem={checkout.problem} />}
      <UpgradeOutcome upgrade={upgrade} returnPath={returnPath} />
      {packs.loading && !buy ? <Skeleton className="h-11 rounded-xl" /> : (
        <Button variant="primary" size="lg" block loading={busy || buy?.ready === false} disabled={!buy} onClick={buy?.run}>
          {buy?.label ?? dialog.buyNothing}
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-ui-xs text-st-fg-2">
        <p>{picked === 'upgrade' ? dialog.savedCard : dialog.comeBack}</p>
        <Link
          to={`/ai-thumbnails/pricing${returnPath ? `?return=${encodeURIComponent(returnPath)}` : ''}`}
          // A plan bought there brings the creator back here, with this action waiting.
          onClick={onCompare}
          className="rounded font-medium text-st-fg underline underline-offset-2 coarse:-my-3 coarse:py-3"
        >
          {dialog.compare}
        </Link>
      </div>
    </div>
  );
}
