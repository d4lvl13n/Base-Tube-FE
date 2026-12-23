import React from 'react';
import { Link } from 'react-router-dom';
import { hubBusiness } from '../../copy/hubBusiness';
import type { DailyPoint, Definitions, Granularity, Totals } from '../../../types/creatorBusiness';
import { cn, Figure, Figures, LineChart, Panel } from '../../ui';
import { HELP_PATH } from './businessHelp';
import {
  currencySeries, earningsCardFeeLine, earningsDefinition, formatMinor, idleCurrencyText, isActivePair, pairMoneyLines, quietMoneyLines, screenWords,
  type CurrencySeries, type MoneyPair,
} from './businessFormat';
import { perPointLabel, pointName, pointTick } from './businessPeriod';

const words = hubBusiness.overview;

/** How earnings are counted, and the way to every other definition. */
export function EarningsInfo({ definitions, search }: { definitions: Partial<Definitions> | undefined; search: string }) {
  const counted = earningsDefinition(definitions);
  return (
    <div className="space-y-2">
      {counted && <p>{screenWords(counted)}</p>}
      <p>{screenWords(earningsCardFeeLine(definitions))}</p>
      <p><Link to={`${HELP_PATH}${search}`} className="text-st-fg underline underline-offset-2">{hubBusiness.counting}</Link></p>
    </div>
  );
}

const before = (pair: MoneyPair, comparison: string | null) =>
  comparison ? hubBusiness.inDaysBefore(formatMinor(pair.previous?.proceeds ?? 0, pair.currency, pair.decimals), comparison) : undefined;

/** Paid purchases whose amount nobody recorded are said in words: 0 would be false. */
const earned = ({ current, currency, decimals }: MoneyPair) =>
  current && current.proceeds === 0 && current.amountUnknownPurchases > 0
    ? hubBusiness.amountNotRecorded
    : formatMinor(current?.proceeds ?? 0, currency, decimals);

function EarningsChart({ series, granularity }: { series: CurrencySeries; granularity: Granularity }) {
  const { currency, decimals, days } = series;
  if (days.length < 2) return null;
  return (
    <LineChart
      className="mt-6"
      name={words.chart(currency, perPointLabel(granularity))}
      keyName={hubBusiness.period.point[granularity]}
      points={days.map(({ day, end, proceeds }) => ({
        key: day,
        label: pointName(day, end, granularity),
        tick: pointTick(day, granularity === 'week' ? 'day' : granularity),
        value: proceeds,
      }))}
      describe={(value) => formatMinor(Math.round(value * 10 ** decimals), currency, decimals)}
    />
  );
}

interface EarningsPanelProps {
  totals: Pick<Totals, 'money'>;
  previous: Pick<Totals, 'money'> | null;
  /** "previous 30 days"; null when there is nothing to compare with. */
  comparison: string | null;
  daily: readonly DailyPoint[];
  granularity: Granularity;
  /** How earnings are counted (`EarningsInfo`). */
  info?: React.ReactNode;
}

/** What the creator earned: one number and one chart per currency, then what took some of it back. */
export function EarningsPanel({ totals, previous, comparison, daily, granularity, info }: EarningsPanelProps) {
  const pairs = pairMoneyLines(totals.money, previous?.money ?? []);
  const paid = pairs.filter(isActivePair);
  const series = currencySeries(daily);
  const several = paid.length > 1;

  if (!paid.length) {
    const earlier = pairs.filter((pair) => (pair.previous?.proceeds ?? 0) > 0).map((pair) => before(pair, comparison));
    return (
      <Panel>
        <Figures>
          <Figure label={hubBusiness.earnings} info={info} value={words.noSales} detail={<span className="flex flex-wrap gap-x-4">{earlier.map((line) => <span key={line}>{line}</span>)}</span>} />
        </Figures>
      </Panel>
    );
  }
  const idle = pairs.map((pair) => idleCurrencyText(pair, comparison)).filter((line): line is string => line !== null);
  return (
    <Panel>
      <div className={cn('grid gap-x-10 gap-y-10', several && 'lg:grid-cols-2')}>
        {paid.map((pair, index) => {
          const line = pair.current;
          const drawn = series.find(({ currency }) => currency === pair.currency);
          const quiet = line ? quietMoneyLines(line) : [];
          return (
            <div key={pair.currency} className="min-w-0">
              <Figures>
                <Figure
                  size="lg"
                  label={several ? hubBusiness.earningsIn(pair.currency) : hubBusiness.earnings}
                  info={index === 0 && info}
                  value={earned(pair)}
                  detail={before(pair, comparison)}
                />
              </Figures>
              {drawn && <EarningsChart series={drawn} granularity={granularity} />}
              {quiet.length > 0 && <ul className="mt-4 space-y-1 text-ui-sm tabular-nums text-st-fg-2">{quiet.map((entry) => <li key={entry}>{entry}</li>)}</ul>}
            </div>
          );
        })}
      </div>
      {idle.length > 0 && <ul className="mt-6 space-y-1 text-ui-sm tabular-nums text-st-fg-2">{idle.map((entry) => <li key={entry}>{entry}</li>)}</ul>}
    </Panel>
  );
}
