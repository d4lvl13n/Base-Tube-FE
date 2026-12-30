import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { WITHDRAWAL_TEXT } from '../../../constants/passConsent';
import { usePurchaseStatus } from '../../../hooks/useOnchainPass';
import { useCheckoutStatus, usePassDetails } from '../../../hooks/usePass';
import { clearCheckoutContext, readCheckoutContext } from '../../../utils/checkoutStorage';
import { hasPurchaseEntitlement, isNegativePurchaseStatus, isPurchaseTerminal } from '../../../utils/purchaseStatus';
import { common } from '../../copy/common';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { publicPassPath } from '../../pass';
import { ButtonLink, LoadError, Spinner } from '../../ui';
import { usePageTitle } from '../../usePageTitle';
import { useTallWindow } from '../useStage';
import { PassStage, passTitle } from './PassStage';

const words = copy.paid;
/** Stripe tells us of a payment within seconds. After that, the person need not wait here. */
const LATE_AFTER_MS = 20_000;

/** Back from the card payment: the pass on its picture, and the way in. */
export default function PaidPage() {
  const [params] = useSearchParams();
  const client = useQueryClient();
  const tall = useTallWindow();
  const session = params.get('session_id');
  const stored = useMemo(() => {
    const checkout = readCheckoutContext();
    return checkout && (!session || checkout.session_id === session) ? checkout : null;
  }, [session]);
  const known = params.get('purchase_id') || stored?.purchase_id || null;

  const lookup = useCheckoutStatus(session, { enabled: Boolean(session) && !known });
  const purchaseId = known || lookup.data?.purchase_id || null;
  const purchase = usePurchaseStatus(purchaseId, { enabled: Boolean(purchaseId), intervalMs: 3000 });
  const status: string = purchase.data?.data?.status || lookup.data?.status || 'reserved';
  const passId = purchase.data?.data?.passId || lookup.data?.pass_id || stored?.passId;
  const { data: pass } = usePassDetails(passId, { enabled: Boolean(passId) });

  const paid = hasPurchaseEntitlement(status);
  const refused = isNegativePurchaseStatus(status);
  const failed = !paid && !refused && (purchaseId ? purchase.isError && !purchase.data : lookup.isError && !lookup.data);
  const waiting = !paid && !refused && !failed;
  usePageTitle(paid ? words.title : pass && passTitle(pass), site.product);

  useEffect(() => { if (isPurchaseTerminal(status)) clearCheckoutContext(); }, [status]);
  // What was read before the payment says the person has no access.
  useEffect(() => {
    if (!paid) return;
    void client.invalidateQueries({ queryKey: ['pass'] });
    void client.invalidateQueries({ queryKey: ['purchased-passes'] });
  }, [paid, client]);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!waiting) { setLate(false); return; }
    const timer = window.setTimeout(() => setLate(true), LATE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [waiting]);

  if (!session && !purchaseId) return <Navigate to="/" replace />;

  const text = 'mt-4 max-w-xl text-ui text-st-fg-2';
  const title = paid ? words.title : failed ? words.unknown : refused ? words.refused[status as keyof typeof words.refused] ?? words.refused.failed : words.checking;
  return (
    <div className="st-stage relative h-[var(--st-page-height)] overflow-hidden bg-st-well">
      <PassStage pass={pass} tall={tall} title={title}>
        <div role="status">
          {pass && <p className="mt-4 text-title font-medium text-st-fg">{passTitle(pass)}</p>}
          {waiting && (late ? <p className={text}>{words.late}</p> : <Spinner className="mt-5 size-6" />)}
        </div>
        {failed && <LoadError className="mt-5 max-w-xl bg-st-overlay" retrying={lookup.isFetching || purchase.isFetching} onRetry={() => void (purchaseId ? purchase.refetch() : lookup.refetch())}>{common.tryAgainLater}</LoadError>}
        {waiting && late && <ButtonLink to="/profile/passes" size="lg" className="mt-6">{words.toPasses}</ButtonLink>}
        {refused && <ButtonLink to={pass ? publicPassPath(pass) : '/discover?tab=passes'} variant="solid" size="lg" className="mt-6">{pass ? words.back : copy.find}</ButtonLink>}
        {paid && (
          <>
            <ButtonLink to={passId ? `/watch/${passId}` : '/profile/passes'} variant="solid" size="lg" className="mt-6"><Play aria-hidden="true" className="fill-current" />{words.watch}</ButtonLink>
            <p className="mt-6 max-w-xl text-ui-xs text-st-fg-2">{WITHDRAWAL_TEXT}</p>
          </>
        )}
      </PassStage>
    </div>
  );
}
