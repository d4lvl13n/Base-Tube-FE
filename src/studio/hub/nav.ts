import { BarChart3, Briefcase, Clapperboard, DollarSign, Images, KeyRound, LayoutDashboard, Share2, Ticket, Tv, Users, Wallet } from 'lucide-react';
import { hub } from '../copy/hub';
import { activeNavPath, type NavItem } from '../shell/nav';

/** Passes are not open everywhere yet: where they are closed, nothing about them is drawn. */
export const PASSES_OPEN = process.env.REACT_APP_SHOW_PASSES === 'true';

export const HUB_HOME = '/creator-hub';
export const ADD_VIDEOS = '/creator-hub/uploads';
export const CREATE_CHANNEL = '/create-channel';

const dashboard: NavItem = { path: HUB_HOME, label: hub.nav.dashboard, icon: LayoutDashboard, owns: [] };
const videos: NavItem = {
  path: '/creator-hub/videos',
  label: hub.nav.videos,
  icon: Clapperboard,
  owns: ['/creator-hub/videos', '/creator-hub/uploads', '/creator-hub/upload', '/creator-hub/content-studio'],
};
const analytics: NavItem = { path: '/creator-hub/analytics', label: hub.nav.analytics, icon: BarChart3, owns: ['/creator-hub/analytics'] };

/** Every day's places, and the phone's bar. */
export const HUB_TABS: readonly NavItem[] = [dashboard, videos, analytics];

export const HUB_NAV: readonly NavItem[] = [
  ...HUB_TABS,
  { path: '/creator-hub/channels', label: hub.nav.channels, icon: Tv, owns: ['/creator-hub/channels', CREATE_CHANNEL] },
  { path: '/thumbnail-gallery', label: hub.nav.gallery, icon: Images, owns: ['/thumbnail-gallery'] },
  { path: '/creator-hub/api', label: hub.nav.api, icon: KeyRound, owns: ['/creator-hub/api'] },
  { path: '/creator-hub/monetization', label: hub.nav.monetization, icon: DollarSign, owns: ['/creator-hub/monetization', '/creator-hub/revenue-simulator'] },
];

/** What a creator sells. */
export const HUB_BUSINESS: readonly NavItem[] = PASSES_OPEN ? [
  { path: '/creator-hub/business', label: hub.nav.overview, icon: Briefcase, owns: ['/creator-hub/business'] },
  { path: '/creator-hub/business/customers', label: hub.nav.customers, icon: Users, owns: ['/creator-hub/business/customers'] },
  // A pass keeps its first address: old links and Stripe's return use it.
  { path: '/creator-hub/business/passes', label: hub.nav.passes, icon: Ticket, owns: ['/creator-hub/business/passes', '/creator-hub/passes', '/creator-hub/create-content-pass'] },
  { path: '/creator-hub/business/sources', label: hub.nav.sources, icon: Share2, owns: ['/creator-hub/business/sources'] },
  { path: '/creator-hub/business/payouts', label: hub.nav.payouts, icon: Wallet, owns: ['/creator-hub/business/payouts'] },
] : [];

const ALL = [...HUB_NAV, ...HUB_BUSINESS];
const here = (pathname: string) => pathname.replace(/\/$/, '');

/** The entry an address belongs to. The dashboard owns its own address only, not the pages under it. */
export const activeHubPath = (pathname: string): string | null =>
  here(pathname) === HUB_HOME ? HUB_HOME : activeNavPath(pathname, ALL);

/** The page's name, for the browser tab. */
export function hubTitle(pathname: string): string | undefined {
  const active = activeHubPath(pathname);
  return hub.titles[here(pathname)] ?? ALL.find((item) => item.path === active)?.label;
}
