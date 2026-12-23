import React from 'react';
import { DECIDED_RESALE_TERMS, pctText } from '../../../utils/passTerms';
import { hubMonetization as words } from '../../copy/hubMonetization';
import { PageArea } from '../../shell/AppFrame';
import { ButtonLink, Disclosure, Figure, Figures, Notice, Page, PageHeader, Panel, Row, Rows } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { CREATOR_PRIMARY_PCT } from './revenueModel';

const { creatorPct, platformPct, sellerPct } = DECIDED_RESALE_TERMS;

/** What a creator can earn with, and the exact terms. Visitors read it too, before they have an account. */
export default function MonetizationPage() {
  return (
    <PageArea>
      <Page width="medium">
        <PageHeader
          title={words.title}
          actions={(
            <>
              <ButtonLink to="/creator-hub/revenue-simulator" variant={PASSES_OPEN ? 'secondary' : 'solid'}>{words.estimate}</ButtonLink>
              {PASSES_OPEN && <ButtonLink to="/creator-hub/create-content-pass" variant="primary">{words.create}</ButtonLink>}
            </>
          )}
        />
        {!PASSES_OPEN && <Notice className="mb-6" title={words.closed} />}
        <Panel title={words.offer}>
          <Figures className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <Figure size="lg" label={words.firstSale} info={words.cardFee} value={pctText(CREATOR_PRIMARY_PCT)} detail={words.platformKeeps(pctText(100 - CREATOR_PRIMARY_PCT))} />
            <Figure size="lg" label={words.resale} value={pctText(creatorPct)} detail={words.resaleSplit(pctText(platformPct), pctText(sellerPct))} />
          </Figures>
          <Rows className="mt-8">
            <Row label={words.cardSales}>{words.cardPayout}</Row>
            <Row label={words.usdcSales}>{words.usdcPayout}</Row>
          </Rows>
        </Panel>
        <section aria-labelledby="monetization-questions" className="mt-10">
          <h2 id="monetization-questions" className="mb-2 text-title font-semibold">{words.questions}</h2>
          {words.answers.map(({ question, answer }) => (
            <Disclosure key={question} summary={question}><p className="pl-6 text-st-fg-2">{answer}</p></Disclosure>
          ))}
        </section>
      </Page>
    </PageArea>
  );
}
