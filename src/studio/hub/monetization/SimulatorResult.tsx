import React from 'react';
import { pctText } from '../../../utils/passTerms';
import { hubMonetization } from '../../copy/hubMonetization';
import { BarList, Figure, Figures, InfoTip, Notice, Row, Rows } from '../../ui';
import { formatMinor } from '../business/businessFormat';
import { CREATOR_PRIMARY_PCT, type SimulatorResult as Result } from './revenueModel';
import type { Simulation } from './useSimulation';

const words = hubMonetization.simulator;

const shareText = (pct: number) => (pct > 0 && pct < 0.1 ? words.tinyShare : pctText(Math.round(pct * 10) / 10));

/** What the pass would earn: one number, what it is made of, and the same pass when fewer or more sell. */
export function SimulatorResult({ simulation: { result, cap, currency, tiered, gridError } }: { simulation: Simulation }) {
  const money = (amount: number) => formatMinor(Math.round(amount * 100), currency, 2, { locale: 'en-US' });
  return (
    <div className="space-y-8">
      <div aria-live="polite">
        <Figures>
          <Figure
            size="lg"
            label={words.earnings}
            info={words.earningsInfo(pctText(CREATOR_PRIMARY_PCT))}
            value={result ? money(result.creatorEarns) : '—'}
            detail={result ? words.sold(result.sold, cap) : !gridError && words.noPass}
          />
        </Figures>
      </div>
      {result && (
        <>
          <Rows>
            <Row label={words.customersPay}>{money(result.buyersPay)}</Row>
            <Row label={words.royalties(result.resalesPerYear)}>{money(result.royaltyPerYear)}</Row>
            <Row label={words.total}>{money(result.firstYearTotal)}</Row>
          </Rows>
          <Levels levels={result.levels} money={money} tiered={tiered} />
          {(result.shareNeededToSellOutPct ?? 0) > 100 && <Notice tone="warning" title={words.tooMany} />}
        </>
      )}
    </div>
  );
}

/** One guess is not a forecast: the same pass, from a quarter sold to all of them. */
function Levels({ levels, money, tiered }: { levels: Result['levels']; money: (amount: number) => string; tiered: boolean }) {
  // With very few passes, a quarter of them is none, or the same number as the next level.
  const rows = levels.filter(({ sold }, index) => sold > 0 && sold !== levels[index + 1]?.sold);
  return (
    <section aria-labelledby="simulator-levels">
      <div className="mb-3 flex items-center gap-1.5">
        <h2 id="simulator-levels" className="text-ui font-semibold text-st-fg">{words.levels}</h2>
        {tiered && <InfoTip label={words.levels}>{words.cheapestFirst}</InfoTip>}
      </div>
      <BarList
        label={words.levels}
        rows={rows.map(({ pct, sold, creatorEarns, sharePct }) => ({
          key: String(pct),
          label: <>{words.passes(sold)}{sharePct !== null && <span className="ml-3 text-st-fg-2">{words.ofSubscribers(shareText(sharePct))}</span>}</>,
          value: creatorEarns,
          text: money(creatorEarns),
        }))}
      />
    </section>
  );
}
