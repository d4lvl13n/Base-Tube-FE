import React from 'react';
import type { PriceTierDto, PublicTierState } from '../../../utils/passPricing';
import { hubPasses } from '../../copy/hubPasses';
import { Table, type TableColumn } from '../../ui';
import { formatMinor } from '../business/businessFormat';

const words = hubPasses.prices;

export interface GridRow extends PriceTierDto {
  /** Passes of this tier that are paid for (the creator's own pass only). */
  paid?: number;
  state?: PublicTierState;
}

export interface PriceTableProps {
  rows: readonly GridRow[];
  currency?: string | null;
  caption?: string;
  className?: string;
}

type NumberedRow = GridRow & { tier: number };

/** The price of a pass that rises by tiers. Nothing for a pass with one price. */
export function PriceTable({ rows, currency, caption = words.label, className }: PriceTableProps) {
  if (rows.length < 2) return null;
  const withSales = rows.some((row) => typeof row.paid === 'number');
  const state = (row: GridRow) => (row.state === 'current' ? words.current : row.state === 'sold' ? words.soldOut : null);
  const columns: TableColumn<NumberedRow>[] = [
    { key: 'tier', header: words.tier, cell: (row) => <span className="flex gap-3 text-st-fg">{row.tier}<span className="text-st-fg-2">{state(row)}</span></span> },
    { key: 'passes', header: withSales ? words.paid : words.passes, align: 'end', cell: (row) => (withSales ? words.paidOf(row.paid ?? 0, row.size) : row.size.toLocaleString('en-US')) },
    { key: 'price', header: words.price, align: 'end', cell: (row) => <span className="text-st-fg">{formatMinor(row.priceCents, currency || 'EUR', 2, { locale: 'en-US' })}</span> },
  ];
  return <Table label={caption} columns={columns} rows={rows.map((row, index) => ({ ...row, tier: index + 1 }))} rowKey={(row) => String(row.tier)} current={(row) => row.state === 'current'} className={className} />;
}
