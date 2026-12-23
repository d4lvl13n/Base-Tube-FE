import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { hubBusiness } from '../../copy/hubBusiness';
import { IconButton, Select } from '../../ui';
import { PAGE_SIZES } from './businessUrlState';

const words = hubBusiness.pager;

interface PagerProps {
  page: number;
  pageSize: number;
  /** Rows on all pages together. */
  total: number;
  onPage: (page: number) => void;
  /** Offered only where the number of rows can be chosen. */
  onPageSize?: (size: number) => void;
}

/** Which rows of a long list are shown, and the way to the others. */
export function Pager({ page, pageSize, total, onPage, onPageSize }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  // An address may name a page that no longer exists.
  const shown = Math.min(page, pages);
  return (
    <nav aria-label={words.label} className="flex min-h-9 flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-ui-sm tabular-nums text-st-fg-2">{words.range((shown - 1) * pageSize + 1, Math.min(total, shown * pageSize), total)}</p>
      <div className="flex items-center gap-2">
        {onPageSize && total > PAGE_SIZES[0] && (
          <Select aria-label={words.size} value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))} className="w-auto">
            {PAGE_SIZES.map((size) => <option key={size} value={size}>{words.perPage(size)}</option>)}
          </Select>
        )}
        {(pages > 1 || page > pages) && (
          <>
            <IconButton label={words.previous} disabled={page <= 1} onClick={() => onPage(Math.min(page - 1, pages))}><ChevronLeft aria-hidden="true" /></IconButton>
            <IconButton label={words.next} disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight aria-hidden="true" /></IconButton>
          </>
        )}
      </div>
    </nav>
  );
}
