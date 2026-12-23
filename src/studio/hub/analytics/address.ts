import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useUrlState } from '../../useUrlState';

export const VIEWS = ['overview', 'videos', 'audience', 'reactions', 'insights'] as const;
export type View = (typeof VIEWS)[number];

/** The names the tabs had before: links to them are still around. */
const FORMER: Record<string, View> = {
  growth: 'overview',
  'video performance': 'videos',
  content: 'audience',
  engagement: 'reactions',
  'ai insights': 'insights',
};

/** `?tab=growth`, in any case, with a space, `-` or `_` between words. */
export function readView(tab: string): View {
  const name = tab.trim().toLowerCase().replace(/[-_\s]+/g, ' ');
  return VIEWS.find((view) => view === name) ?? FORMER[name] ?? 'overview';
}

export type Period = '7d' | '30d' | 'all';
/** Only the list of videos is counted over 90 days. */
export type VideoPeriod = Period | '90d';

const PERIODS: readonly Period[] = ['7d', '30d', 'all'];
const VIDEO_PERIODS: readonly VideoPeriod[] = ['7d', '30d', '90d', 'all'];
/** The dashboard already tells the last 7 days. */
const DEFAULT_PERIOD = '30d';

export const daysOf = (period: VideoPeriod): number | null => (period === 'all' ? null : Number.parseInt(period, 10));

/** The view that is open and the period it is counted over. */
export function useView() {
  const [tab, setTab] = useUrlState<string>('tab', 'overview');
  const view = readView(tab);
  const [period, setPeriod] = useUrlState<VideoPeriod>('period', DEFAULT_PERIOD, view === 'videos' ? VIDEO_PERIODS : PERIODS);
  return { view, setView: setTab as (view: View) => void, period, setPeriod, periods: view === 'videos' ? VIDEO_PERIODS : PERIODS };
}

/**
 * The video whose statistics are open beside the page (`?video=123`). Opening it adds a place in
 * the history, so Back closes it; closing it goes back there.
 */
export function useOpenVideo() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { fromPage } = (useLocation().state ?? {}) as { fromPage?: boolean };
  const open = useCallback((id: string | number) => {
    const next = new URLSearchParams(params);
    next.set('video', String(id));
    navigate({ search: `?${next}` }, { state: { fromPage: true }, preventScrollReset: true });
  }, [navigate, params]);
  const close = useCallback(() => {
    if (fromPage) { navigate(-1); return; }
    setParams((current) => { const next = new URLSearchParams(current); next.delete('video'); return next; }, { replace: true, preventScrollReset: true });
  }, [fromPage, navigate, setParams]);
  return { videoId: params.get('video'), open, close };
}

export const VIDEO_SORTS = ['views', 'likes', 'comments', 'time', 'part', 'added'] as const;
export type VideoSort = (typeof VIDEO_SORTS)[number];
export type SortOrder = 'desc' | 'asc';

/** How the list of videos is sorted and searched. */
export function useVideoListAddress() {
  const [search, setSearch] = useUrlState<string>('q', '');
  const [sort, setSort] = useUrlState<VideoSort>('sort', 'views', VIDEO_SORTS);
  const [order, setOrder] = useUrlState<SortOrder>('order', 'desc', ['desc', 'asc']);
  /** The same column again turns it over; another starts from its largest value. */
  const sortBy = (next: VideoSort) => {
    setOrder(next === sort && order === 'desc' ? 'asc' : 'desc');
    setSort(next);
  };
  return { search, setSearch, sort, order, sortBy };
}
