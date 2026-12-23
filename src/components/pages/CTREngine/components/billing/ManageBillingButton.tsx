import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { billing } from '../../../../../studio/copy/billing';
import { BillingProblem } from '../../../../../studio/billing/BillingProblem';
import { useBillingPortal } from '../../../../../studio/billing/useBillingPortal';
import { Button, cn, type ButtonStyle } from '../../../../../studio/ui';

export interface ManageBillingButtonProps extends ButtonStyle {
  label?: string;
  returnPath?: string;
  className?: string;
}

/** Opens Stripe's billing page. The arrow says that it leaves the Studio. */
export function ManageBillingButton({ label = billing.portal.manage, returnPath, className, ...style }: ManageBillingButtonProps) {
  const { opening, problem, open } = useBillingPortal(returnPath);
  return (
    <span className={cn('inline-flex flex-col items-start gap-2', style.block && 'flex w-full')}>
      <Button {...style} loading={opening} className={className} onClick={() => void open()}>
        {label}
        <ArrowUpRight aria-hidden="true" className="opacity-60" />
      </Button>
      {problem && <BillingProblem problem={problem} />}
    </span>
  );
}

export default ManageBillingButton;
