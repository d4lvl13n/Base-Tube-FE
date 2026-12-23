import React, { useRef } from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { CampaignRow, SourceRow } from '../../../types/creatorBusiness';
import { Row, Rows, Sheet, Table, type TableColumn } from '../../ui';
import { Amounts } from './Amounts';
import { formatCount } from './businessFormat';

const words = hubBusiness.sources;

/** Visits that nobody counted are not 0 visits. */
const visitors = (value: number | null) => (value === null ? words.notCounted : formatCount(value));

const COLUMNS: ReadonlyArray<TableColumn<SourceRow>> = [
  { key: 'source', header: words.columns.source, cell: (row) => row.label },
  { key: 'visitors', header: words.columns.visitors, align: 'end', from: 'lg', cell: (row) => visitors(row.uniqueVisitors) },
  { key: 'checkouts', header: words.columns.checkouts, align: 'end', from: 'lg', cell: (row) => formatCount(row.checkoutsStarted) },
  { key: 'customers', header: words.columns.customers, align: 'end', from: 'md', cell: (row) => formatCount(row.buyers) },
  { key: 'purchases', header: words.columns.purchases, align: 'end', from: 'sm', cell: (row) => formatCount(row.paidPurchases) },
  { key: 'earnings', header: hubBusiness.earnings, align: 'end', cell: (row) => <Amounts lines={row.money} /> },
];

const CAMPAIGN_COLUMNS: ReadonlyArray<TableColumn<CampaignRow>> = [
  { key: 'campaign', header: words.columns.campaign, cell: (row) => row.campaign ?? words.noCampaign },
  { key: 'checkouts', header: words.columns.checkouts, align: 'end', from: 'md', cell: (row) => formatCount(row.checkoutsStarted) },
  { key: 'customers', header: words.columns.customers, align: 'end', from: 'md', cell: (row) => formatCount(row.buyers) },
  { key: 'purchases', header: words.columns.purchases, align: 'end', cell: (row) => formatCount(row.paidPurchases) },
  { key: 'earnings', header: hubBusiness.earnings, align: 'end', cell: (row) => <Amounts lines={row.money} /> },
];

/** The campaigns of one source, and on a small screen the facts its row had no room for. */
function Campaigns({ source }: { source: SourceRow }) {
  return (
    <div className="space-y-6">
      <Rows className="lg:hidden">
        <Row label={words.columns.visitors}>{visitors(source.uniqueVisitors)}</Row>
        <Row label={words.columns.checkouts}>{formatCount(source.checkoutsStarted)}</Row>
        <Row label={words.columns.customers}>{formatCount(source.buyers)}</Row>
      </Rows>
      {source.campaigns.length ? (
        <div className="-mx-3">
          <Table label={words.campaignsOf(source.label)} columns={CAMPAIGN_COLUMNS} rows={source.campaigns} rowKey={(row) => row.campaign ?? ''} />
          {source.campaignsTruncated && <p className="px-3 pt-3 text-ui-sm text-st-fg-2">{words.top20}</p>}
        </div>
      ) : <p className="text-ui-sm text-st-fg-2">{words.noCampaigns}</p>}
    </div>
  );
}

interface SourceTableProps {
  sources: readonly SourceRow[];
  /** The source whose campaigns are open. */
  open: string | null;
  onOpen: (key: string | null) => void;
}

/** Where people came from: how many came, started to pay, and paid. A row opens its campaigns. */
export function SourceTable({ sources, open, onOpen }: SourceTableProps) {
  const chosen = sources.find(({ key }) => key === open);
  // What the sheet shows stays in it while it closes.
  const last = useRef(chosen);
  if (chosen) last.current = chosen;
  const shown = chosen ?? last.current;
  return (
    <>
      <Table label={words.list} columns={COLUMNS} rows={sources} rowKey={(row) => row.key} onOpen={(row) => onOpen(row.key)} current={(row) => row === chosen} />
      <Sheet size="lg" open={Boolean(chosen)} onOpenChange={(next) => !next && onOpen(null)} title={shown ? words.campaignsOf(shown.label) : words.list}>
        {shown && <Campaigns source={shown} />}
      </Sheet>
    </>
  );
}
