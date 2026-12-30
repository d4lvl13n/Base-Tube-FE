import React, { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { WalletFeature } from '../../../contexts/wallet/WalletFeature';
import { usePassDetails } from '../../../hooks/usePass';
import { usePassVisitBeacon } from '../../../hooks/usePassVisitBeacon';
import type { Pass } from '../../../types/pass';
import { publicSaleCopy } from '../../../utils/passSaleCopy';
import { leftAtPriceText, pricingOf, thenPriceText } from '../../../utils/passPricing';
import { readCryptoCheckoutContext } from '../../../utils/checkoutStorage';
import { buyerAllowanceOf } from '../../../utils/passTerms';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { Button, ButtonLink, cn, EmptyState, FloatingBar, LoadError, Skeleton } from '../../ui';
import { usePageTitle } from '../../usePageTitle';
import { useUrlState } from '../../useUrlState';
import { RisingSheet } from '../RisingSheet';
import { toTop } from '../scroll';
import { useBarPlace } from '../useBarPlace';
import { StageDim, useRise, useTallWindow } from '../useStage';
import { Instead } from '../wall/WallEnd';
import { StagePanel } from '../watch/StagePanel';
import { Checkout } from './Checkout';
import { canBuy, leftToBuy, unitPriceOf } from './offer';
import { PANEL_PLACE, PassCreator, PassStage, PassStageSkeleton, passTitle } from './PassStage';
import { SaleDetails } from './SaleDetails';
import { useOwnedPass } from './useOwnedPass';

const words = copy.sale;
const PASSES = '/discover?tab=passes';

/** A pass on sale: its picture fills the window, with its price and the way to buy it. What it holds rises over it. */
export default function PassSalePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: pass, error, isPending, isFetching, refetch } = usePassDetails(slug);
  usePageTitle(pass && passTitle(pass), site.product);
  usePassVisitBeacon(pass ? { id: pass.id, publish_status: pass.publish_status, channel: pass.channel as { user_id?: string | null } | undefined } : null);

  if (pass) return <Sale key={pass.id} pass={pass} reload={() => void refetch()} />;
  if (isPending) return <div className="relative h-[var(--st-page-height)] bg-st-well"><PassStageSkeleton /></div>;
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  return (
    <Instead>
      {status === 404
        ? <EmptyState heading="h1" title={copy.missing} action={<ButtonLink variant="solid" to={PASSES}>{copy.find}</ButtonLink>} />
        : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{copy.failed}</LoadError>}
    </Instead>
  );
}

function Sale({ pass, reload }: { pass: Pass; reload: () => void }) {
  const tall = useTallWindow();
  const [panel, setPanel] = useUrlState<'buy' | ''>('panel', '', ['buy']);
  const { owned, checking } = useOwnedPass(pass);
  const stage = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLElement>(null);
  const covered = useRise(stage, rise);
  const place = useBarPlace();
  // A wallet pays from inside the panel: what it is doing goes on when the panel closes, or after a reload.
  const [started, setStarted] = useState(() => readCryptoCheckoutContext()?.passId === pass.id);

  const allowance = buyerAllowanceOf(pass);
  const onSale = canBuy(pass);
  const mayBuy = onSale && !(allowance !== null && allowance.remaining <= 0);
  const open = panel === 'buy' && (mayBuy || started);
  const beside = open && !tall;
  const buy = () => { toTop(); setStarted(true); setPanel('buy'); };
  const close = () => setPanel('');
  const panelPlace = tall ? PANEL_PLACE.tall : PANEL_PLACE.wide;
  /** The panel, before what is in it. */
  const waiting = (content: React.ReactNode) => <>{open && <StagePanel title={copy.pay.title} onClose={close} className={panelPlace}>{content}</StagePanel>}</>;

  return (
    <div className="st-stage">
      <div ref={stage} className={cn('sticky top-[var(--st-page-sticky)] overflow-hidden bg-st-well', tall ? (open ? 'h-[var(--st-page-height)] md:[--stage-top:4.75rem]' : 'h-[min(calc(var(--st-page-height)-5rem),calc(56.25vw+27rem))]') : 'h-[calc(var(--st-page-height)-5.5rem)]')}>
        <PassStage pass={pass} tall={tall} beside={beside} title={passTitle(pass)}>
          <PassCreator pass={pass} className="mt-5" />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4">
            {checking ? <Skeleton className="h-11 w-40 rounded-xl" /> : (
              <>
                {owned && <ButtonLink to={`/watch/${pass.id}`} variant="solid" size="lg"><Play aria-hidden="true" className="fill-current" />{words.watch}</ButtonLink>}
                {mayBuy && <Button size="lg" variant={owned ? 'secondary' : 'primary'} aria-expanded={open} onClick={buy} className="min-w-28">{owned ? words.buyMore : words.buy}</Button>}
                {!owned && onSale && <Offer pass={pass} />}
                {!owned && !onSale && <Closed pass={pass} />}
              </>
            )}
          </div>
        </PassStage>
        {(open || started) && (
          <WalletFeature fallback={waiting(<Skeleton className="h-40 rounded-xl" />)} failed={(retry) => waiting(<LoadError onRetry={retry}>{copy.pay.failed}</LoadError>)}>
            <Checkout pass={pass} open={open} onOpen={buy} onClose={close} onPriceMoved={reload} className={panelPlace} />
          </WalletFeature>
        )}
        {!open && <StageDim />}
      </div>

      <RisingSheet ref={rise} label={words.contents} className="pb-36"><SaleDetails pass={pass} owned={owned} /></RisingSheet>
      {covered && !owned && !checking && mayBuy && !open && (
        <FloatingBar className={place}>
          <Button variant="primary" onClick={buy} className="h-11 rounded-full px-6 shadow-st-float">{words.buy}<span className="tabular-nums">{unitPriceOf(pass)}</span></Button>
        </FloatingBar>
      )}
    </div>
  );
}

/** What it costs, and how many are left. */
function Offer({ pass }: { pass: Pass }) {
  const pricing = pricingOf(pass);
  const left = leftToBuy(pass);
  const facts = pricing.mode === 'tiered'
    ? [leftAtPriceText(pricing), thenPriceText(pricing, pass.currency || 'EUR')]
    : [left !== null && pass.supply_cap ? words.left(left, pass.supply_cap) : null];
  return (
    <p className="flex flex-wrap items-baseline gap-x-4 tabular-nums">
      <span className="text-display font-semibold text-st-fg">{unitPriceOf(pass)}</span>
      {facts.filter(Boolean).map((fact) => <span key={fact as string} className="text-ui text-st-fg-2">{fact}</span>)}
    </p>
  );
}

/** Why it cannot be bought. */
function Closed({ pass }: { pass: Pass }) {
  const reason = publicSaleCopy({ ...pass, can_purchase: false });
  return reason && <div className="max-w-xl"><p className="text-title font-semibold text-st-fg">{reason.headline}</p><p className="mt-1 text-ui text-st-fg-2">{reason.body}</p></div>;
}
