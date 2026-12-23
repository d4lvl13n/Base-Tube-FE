import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { CustomerPurchase } from '../../../types/creatorBusiness';
import { Panel, Table, type TableColumn } from '../../ui';
import { formatMinor, formatMoment, formatMomentDate } from './businessFormat';

const words = hubBusiness.customer;

/** What went wrong with one purchase, in words. A purchase that stands has nothing to say. */
function troubles({ refund, disputedAt, accessState, currency, decimals }: CustomerPurchase): string[] {
  const lines: string[] = [];
  if (refund) {
    const amount = refund.amountReturned === null ? hubBusiness.money.amountNotRecorded : hubBusiness.money.returned(formatMinor(refund.amountReturned, currency, decimals));
    lines.push(refund.refundedAt ? words.refundedOn(formatMomentDate(refund.refundedAt), amount) : words.refunded(amount));
    lines.push(refund.accessRemoved ? words.accessRemoved : words.accessKept);
  } else if (accessState === 'refunded') lines.push(hubBusiness.customers.access.refunded);
  if (disputedAt || accessState === 'disputed') lines.push(disputedAt ? words.disputedOn(formatMomentDate(disputedAt)) : words.disputed);
  if (accessState === 'none' && !lines.length) lines.push(words.noAccess);
  return lines;
}

/** What the creator earned; struck through once a refund or a dispute took it back. */
function Earned({ proceeds, currency, decimals, accessState }: CustomerPurchase) {
  if (proceeds === null) return <span>{hubBusiness.amountNotRecorded}</span>;
  const amount = formatMinor(proceeds, currency, decimals);
  if (accessState !== 'refunded' && accessState !== 'disputed') return <span className="font-medium text-st-fg">{amount}</span>;
  return <><s>{amount}</s><span className="sr-only">, {words.notCounted}</span></>;
}

const COLUMNS: ReadonlyArray<TableColumn<CustomerPurchase>> = [
  {
    key: 'pass',
    header: words.columns.pass,
    cell: (row) => (
      <>
        <span className="block truncate">{row.passTitle || hubBusiness.untitledPass}</span>
        {row.quantity > 1 && <span className="block text-ui-xs font-normal text-st-fg-2">{hubBusiness.passes(row.quantity)}</span>}
        {troubles(row).map((line) => <span key={line} className="block whitespace-normal text-ui-xs font-normal text-st-warning-fg">{line}</span>)}
      </>
    ),
  },
  { key: 'earnings', header: hubBusiness.earnings, align: 'end', cell: (row) => <Earned {...row} /> },
  { key: 'paid', header: words.columns.paid, align: 'end', from: 'sm', cell: (row) => formatMoment(row.paidAt) },
  { key: 'payment', header: words.columns.payment, from: 'lg', cell: (row) => (row.rail === 'card' ? words.card : words.crypto) },
  {
    key: 'source',
    header: words.columns.source,
    from: 'lg',
    cell: (row) => <><span className="block">{row.source.label}</span>{row.campaign && <span className="block max-w-48 truncate text-ui-xs">{words.campaign(row.campaign)}</span>}</>,
  },
];

interface CustomerPurchasesProps {
  purchases: readonly CustomerPurchase[];
  /** The period and channel, kept on the way to a pass. */
  search: string;
  /** The way to the other pages, when there are any. */
  pager?: React.ReactNode;
}

/** Everything a customer bought from this creator. A row opens the pass. */
export const CustomerPurchases = ({ purchases, search, pager }: CustomerPurchasesProps) => (
  <Panel title={words.purchases} bodyClassName="px-2 pb-2 pt-3">
    <Table label={words.purchases} columns={COLUMNS} rows={purchases} rowKey={(row) => row.purchaseId} to={(row) => `/creator-hub/passes/${encodeURIComponent(row.passId)}${search}`} />
    {pager && <div className="px-3 py-3">{pager}</div>}
  </Panel>
);
