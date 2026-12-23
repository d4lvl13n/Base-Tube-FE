import type { SearchSort, SearchVideosOptions } from '@basetube/api';

/**
 * Duration buckets, in seconds.
 *
 * Three buckets, because the useful question is "a clip, an episode, or a
 * long one" — a slider would ask people to guess at a number they do not have.
 *
 * The server's bounds are inclusive on both ends, so the buckets stop one
 * second short of the next one's floor. Sharing the boundary would put a
 * 240-second video in two buckets at once and make the facet counts add up to
 * more than the result set.
 */
export const DURATION_BUCKETS = [
  { id: 'short', maxDuration: 239 },
  { id: 'medium', minDuration: 240, maxDuration: 1199 },
  { id: 'long', minDuration: 1200 },
] as const;

export type DurationBucketId = (typeof DURATION_BUCKETS)[number]['id'];

export const SORTS: readonly SearchSort[] = ['relevance', 'newest', 'views', 'trending'];

export interface SearchFilters {
  query: string;
  sort: SearchSort;
  categories: string[];
  duration: DurationBucketId | null;
  channelId: number | null;
}

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  sort: 'relevance',
  categories: [],
  duration: null,
  channelId: null,
};

const isDurationBucket = (value: string): value is DurationBucketId =>
  DURATION_BUCKETS.some((bucket) => bucket.id === value);

/**
 * Reads the filter state out of the URL.
 *
 * The URL is the only source of truth for filters, so a result page can be
 * pasted to someone else and land them on the same results. `sort=date` is the
 * spelling the old page wrote; it still means newest.
 */
export function readFilters(params: URLSearchParams): SearchFilters {
  const rawSort = params.get('sort');
  const sort: SearchSort =
    rawSort === 'date' ? 'newest' : SORTS.includes(rawSort as SearchSort) ? (rawSort as SearchSort) : 'relevance';

  const rawDuration = params.get('duration') ?? '';
  const rawChannel = Number(params.get('channelId'));

  return {
    query: params.get('query') ?? '',
    sort,
    categories: params.getAll('category').filter(Boolean),
    duration: isDurationBucket(rawDuration) ? rawDuration : null,
    channelId: Number.isFinite(rawChannel) && rawChannel > 0 ? rawChannel : null,
  };
}

/** Writes filter state back to the URL, leaving defaults out. */
export function writeFilters(filters: SearchFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query) params.set('query', filters.query);
  if (filters.sort !== 'relevance') params.set('sort', filters.sort);
  filters.categories.forEach((category) => params.append('category', category));
  if (filters.duration) params.set('duration', filters.duration);
  if (filters.channelId) params.set('channelId', String(filters.channelId));
  return params;
}

/** Turns filter state into the request the search endpoint expects. */
export function toSearchOptions(
  filters: SearchFilters,
  page: number,
  limit: number
): SearchVideosOptions {
  const bucket = DURATION_BUCKETS.find((entry) => entry.id === filters.duration);
  return {
    query: filters.query,
    page,
    limit,
    sort: filters.sort,
    categories: filters.categories,
    channelId: filters.channelId ?? undefined,
    minDuration: bucket && 'minDuration' in bucket ? bucket.minDuration : undefined,
    maxDuration: bucket && 'maxDuration' in bucket ? bucket.maxDuration : undefined,
  };
}

/** Nothing narrows the results. */
export const NO_FILTER = { categories: [], duration: null, channelId: null } satisfies Partial<SearchFilters>;

/** How many choices narrow the results, beyond the words themselves. */
export const countFilters = ({ categories, duration, channelId }: SearchFilters): number =>
  categories.length + Number(duration !== null) + Number(channelId !== null);

export const hasActiveFilters = (filters: SearchFilters): boolean => countFilters(filters) > 0;

/** Toggles one category on or off, preserving the order they were added in. */
export function toggleCategory(categories: string[], category: string): string[] {
  return categories.includes(category)
    ? categories.filter((entry) => entry !== category)
    : [...categories, category];
}
