import React from 'react';
import { WalletFeature } from '../../../contexts/wallet/WalletFeature';
import type { Pass } from '../../../types/pass';
import { descriptionToPlainText } from '../../../utils/descriptionText';
import { resaleBuyerSentence, resaleTermsOf } from '../../../utils/passTerms';
import { pass as copy } from '../../copy/pass';
import { Disclosure } from '../../ui';
import { Description } from '../watch/Description';
import { IncludedFiles } from './PassFiles';
import { PassVideos } from './PassVideos';
import ResaleMarket from './ResaleMarket';

const words = copy.sale;
const heading = 'mb-4 text-heading font-semibold text-st-fg';

/** What rises over the picture of a pass on sale: its videos and files, what its creator says of it, the questions people ask. */
export function SaleDetails({ pass, owned }: { pass: Pass; owned: boolean }) {
  const resellable = pass.resale_available === true;
  const about = descriptionToPlainText(pass.description ?? undefined).trim();
  const files = pass.included_files ?? [];
  const { get, wallet, resell } = words.faq;
  const questions = [
    { ask: get.ask, answer: files.length > 0 ? get.withFiles : get.answer },
    { ask: wallet.ask, answer: wallet.answer },
    { ask: resell.ask, answer: resellable ? resell.yes(resaleBuyerSentence(resaleTermsOf(pass))) : resell.no },
  ];
  return (
    <div className="space-y-12">
      <section>
        <h2 className={heading}>{words.contents}</h2>
        <PassVideos pass={pass} open={owned} described />
      </section>
      {files.length > 0 && <section><h2 className="mb-2 text-heading font-semibold text-st-fg">{words.included}</h2><IncludedFiles files={files} owned={owned} /></section>}
      <WalletMarket pass={pass} />
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
        {about && <section><h2 className={heading}>{words.about}</h2><Description content={pass.description} /></section>}
        <section>
          <h2 className={heading}>{words.questions}</h2>
          {questions.map(({ ask, answer }) => <Disclosure key={ask} summary={ask}><p className="pl-6 text-ui text-st-fg-2">{answer}</p></Disclosure>)}
        </section>
      </div>
    </div>
  );
}

/** Buying from a holder, or reselling one's own: only where resale is open. */
function WalletMarket({ pass }: { pass: Pass }) {
  if (pass.resale_available !== true) return null;
  // The last passes can be in someone's checkout: they may come back.
  const soldOut = pass.pricing?.state === 'sold_out' || (pass.purchase_block_reason_code === 'PASS_SOLD_OUT' && pass.pricing?.state !== 'all_reserved');
  return <WalletFeature fallback={<></>}><ResaleMarket passId={pass.id} available soldOut={soldOut} resale={pass.resale} /></WalletFeature>;
}
