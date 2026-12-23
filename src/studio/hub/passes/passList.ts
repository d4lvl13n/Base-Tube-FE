import type { Pass } from '../../../types/pass';
import { isPublished, soldCount } from './passHelpers';

export const FILTERS = ['all', 'live', 'drafts'] as const;
export const SORTS = ['newest', 'name', 'sold'] as const;
export const DIRECTIONS = ['asc', 'desc'] as const;

export interface PassView {
  filter: (typeof FILTERS)[number];
  search: string;
  sort: (typeof SORTS)[number];
  direction: (typeof DIRECTIONS)[number];
}

/** The passes a view shows, in its order. `newest` is the order of the server. */
export function viewPasses(passes: readonly Pass[], { filter, search, sort, direction }: PassView): Pass[] {
  const text = search.trim().toLowerCase();
  const found = passes.filter((pass) =>
    (filter === 'all' || (filter === 'live') === isPublished(pass)) && (!text || (pass.title ?? '').toLowerCase().includes(text)));
  if (sort === 'newest') return found;
  const turn = direction === 'asc' ? 1 : -1;
  return found.sort((a, b) => turn * (sort === 'name' ? (a.title ?? '').localeCompare(b.title ?? '', 'en') : soldCount(a) - soldCount(b)));
}
