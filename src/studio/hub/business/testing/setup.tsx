import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type {
  ChannelReadiness, CustomerRow, MoneyLine, OverviewResponse, PassRow, PayoutLine, PayoutsResponse, ReadinessItem, ReadinessResponse, SourceRow, Totals,
} from '../../../../types/creatorBusiness';
import { TooltipProvider } from '../../../ui';

/** Intl keeps an amount on one line with a no-break space. */
export const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00a0/g, ' ').replace(/\u200b/g, '');

const Address = () => { const { pathname, search, hash } = useLocation(); return <output data-testid="address">{pathname + search + hash}</output>; };
export const address = () => decodeURIComponent(screen.getByTestId('address').textContent ?? '');

/** A page at its address, as the app shows it. Failures are shown at once: retries would take seconds. */
export function showPage(path: string, page: React.ReactElement, at: string | { pathname: string; search?: string; hash?: string; state?: unknown } = path) {
  const client = new QueryClient();
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[at]}>
          <Address />
          <Routes><Route path={path} element={page} /><Route path="*" element={null} /></Routes>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

/** A figure is its name, then its value, then its scale. */
export const figure = async (name: string) => {
  const term = (await screen.findAllByRole('term')).find((item) => item.textContent === name);
  if (!term) throw new Error(`No figure named "${name}"`);
  return within(term.parentElement as HTMLElement).getAllByRole('definition').map((item) => plain(item.textContent));
};

/** The server broke, without a word. */
export const BROKEN = { response: { status: 500, data: {} } };
/** What the API answers when it refuses. */
export const refused = (status: number, code: string, message = 'The server says no, in a sentence.') => ({ response: { status, data: { success: false, error: { code, message } } } });

const partly = { amount: null, knownFor: 0, unknownFor: 0 };
export const money = (over: Partial<MoneyLine> = {}): MoneyLine => ({
  currency: 'EUR', decimals: 2, purchases: 4, units: 4, gross: 5000, platformFee: 500, proceeds: 4500, amountUnknownPurchases: 0, processingFee: partly, netReceived: partly,
  refunds: { count: 0, refundedPurchasesGross: 0, amountReturned: 0, amountUnknownCount: 0, keptAccessCount: 0, keptAccessAmount: 0 },
  disputes: { count: 0, gross: 0, amountUnknownCount: 0 },
  ...over,
});
export const totals = (over: Partial<Totals> = {}): Totals => ({
  purchases: 4, units: 4, buyers: 3, newBuyers: 2, returningBuyers: 1, amountUnknownPurchases: 0, refunds: { count: 0 }, disputes: { count: 0 }, money: [money()], ...over,
});
export const NOTHING = totals({ purchases: 0, units: 0, buyers: 0, newBuyers: 0, returningBuyers: 0, money: [] });

const RANGE = { from: '2026-10-14', to: '2026-11-12', days: 30, allTime: false };
const CHANNELS = [{ id: 1, name: 'Base Tube', handle: 'basetube' }, { id: 2, name: 'Second', handle: 'second' }];
const scope = (over: object = {}) => ({ channelId: null, channels: CHANNELS, passCount: 2, ...over });
const day = (value: string, proceeds: number) => ({ day: value, end: value, purchases: 1, buyers: 1, money: [{ currency: 'EUR', decimals: 2, purchases: 1, proceeds }] });

export const overview = (over: object = {}) => ({
  salesEnabled: true, salesDisabledReason: null, range: RANGE, previousRange: RANGE, scope: scope(), totals: totals(), previous: totals({ purchases: 2, money: [money({ proceeds: 1000 })] }),
  granularity: 'day', daily: [day('2026-11-11', 2000), day('2026-11-12', 2500)],
  funnel: { visits: 90, uniqueVisitors: 60, visitCountingSince: '2026-01-01', visitsCoverWholeRange: true, checkoutsStarted: 9, paid: 4, abandoned: 5, visitConversion: 0.06, checkoutConversion: 0.44 },
  holdersNow: { activeHolders: 21, neverOpened: 3 }, definitions: {}, generatedAt: '2026-11-12T10:00:00Z', ...over,
}) as unknown as OverviewResponse;

export const pass = (over: Partial<PassRow> = {}) => ({
  passId: 'gold', title: 'Gold pass', channelId: 1, status: 'on_sale', statusLabel: 'On sale', publicUrl: 'https://example.com/p/gold', purchaseBlock: null, salePause: null, totals: totals(), ...over,
}) as unknown as PassRow;
export const passes = (...items: PassRow[]) => ({ items, scope: scope({ passCount: items.length }), pagination: { page: 1, pageSize: 100, total: items.length } });

export const source = (over: Partial<SourceRow> = {}): SourceRow => ({
  key: 'youtube', label: 'YouTube', visits: 50, uniqueVisitors: 40, checkoutsStarted: 6, checkoutsPaid: 3, paidPurchases: 3, buyers: 2,
  money: [{ currency: 'EUR', decimals: 2, proceeds: 4500, amountUnknownPurchases: 0 }], visitorConversion: 0.05, checkoutConversion: 0.5, campaigns: [], campaignsTruncated: false, ...over,
});
export const sources = (rows: SourceRow[] = [source()], over: object = {}) => ({ range: RANGE, scope: scope(), visitCountingSince: '2026-01-01', visitsCoverWholeRange: true, sources: rows, definitions: {}, ...over });

export const step = (over: Partial<ReadinessItem> = {}): ReadinessItem => ({ key: 'channel_active', state: 'done', title: 'Channel active', detail: 'Your channel is active.', required: true, action: null, basetubeReason: null, passes: [], ...over });
export const channelSteps = (items: ReadinessItem[], over: object = {}) => ({
  channelId: 1, channelName: 'Base Tube', ready: items.every(({ required, state }) => !required || state === 'done'), summary: '', items, review: { requestedAt: null }, ...over,
}) as unknown as ChannelReadiness;
export const readiness = (channels: ChannelReadiness[] = [channelSteps([step()])], over: object = {}) => ({ salesEnabled: true, salesDisabledReason: null, channels, ...over }) as unknown as ReadinessResponse;

export const customer = (over: Partial<CustomerRow> = {}): CustomerRow => ({
  customerId: 'c1', displayName: 'Ada Lovelace', accountDeleted: false, email: 'ada@example.com', emailHidden: null, firstPurchaseAt: '2026-11-01T10:00:00Z', lastPurchaseAt: '2026-11-03T10:00:00Z', purchases: 2, passesBought: 2, passesHeld: 2,
  accessState: 'active', opened: { state: 'opened', passesHeld: 2, passesOpened: 1, videosOpened: 3, videosAvailable: 5 }, paidToYou: [{ currency: 'EUR', decimals: 2, amount: 2700, amountUnknownPurchases: 0 }],
  firstSource: { key: 'youtube', label: 'YouTube' }, isReturning: false, canContact: true, canContactSince: '2026-11-01T10:00:00Z', ...over,
});
export const customers = (items: CustomerRow[] = [customer()], over: object = {}) => ({
  range: RANGE, scope: scope(), sort: 'last_purchase', dir: 'desc', sortCurrency: 'EUR', filters: {}, items, pagination: { page: 1, pageSize: 25, total: items.length }, exportRowCap: 10000, ...over,
});

export const payout = (over: Partial<PayoutLine> = {}): PayoutLine => ({
  currency: 'EUR', decimals: 2, salesCount: 3, sold: 3000, baseTubeFee: 300, creatorShare: 2700, settled: 2700, settledCount: 3, pending: 0, pendingCount: 0, pendingSince: null, pendingRoutes: [], failed: 0, failedCount: 0,
  refundedCount: 0, refundedGross: 0, disputedCount: 0, disputedGross: 0, withoutAmount: 0, lastSettledAt: '2026-11-03T10:00:00Z', lastDistributionAt: null, ...over,
});
const READY = { connected: true, detailsSubmitted: true, canReceiveCardMoney: true, summary: 'Stripe account ready for card payments' };
export const cardChannel = (over: object = {}) => ({ channelId: 1, name: 'Base Tube', stripeAccount: READY, lines: [payout()], ...over });
export const payouts = (over: object = {}) => ({
  range: null, scope: scope(), card: { channels: [cardChannel()] }, crypto: { lines: [], destinations: [], lastDistributionAt: null }, payoutChoices: [], notes: [], ...over,
}) as unknown as PayoutsResponse;
