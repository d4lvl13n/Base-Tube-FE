import { Compass, Clapperboard, House, ImagePlus, Trophy, Tv, UsersRound } from 'lucide-react';
import { site } from '../copy/site';
import { activeNavPath, type NavItem } from '../shell/nav';

const own = (path: string, label: string, icon: NavItem['icon'], owns: readonly string[] = [path]): NavItem => ({ path, label, icon, owns });

export const HOME = '/';
export const DISCOVER = '/discover';
export const CHANNELS = '/channel';
export const SUBSCRIPTIONS = '/subscribed';

const home = own(HOME, site.nav.home, House, []);

/** Every day's places, and the phone's bar. */
export const SITE_TABS: readonly NavItem[] = [
  home,
  own(DISCOVER, site.nav.discover, Compass),
  own(SUBSCRIPTIONS, site.nav.subscriptions, Tv),
];

export const SITE_NAV: readonly NavItem[] = [
  ...SITE_TABS,
  own(CHANNELS, site.nav.channels, UsersRound),
  own('/leaderboard', site.nav.leaderboard, Trophy),
];

/** Where a person makes something: other parts of Base.Tube. */
export const CREATE_NAV: readonly NavItem[] = [
  own('/creator-hub', site.nav.creatorHub, Clapperboard),
  own('/ai-thumbnails/generate', site.nav.studio, ImagePlus),
];

const here = (pathname: string) => pathname.replace(/\/$/, '');

/** The entry an address belongs to. Home owns its own address only. */
export const activeSitePath = (pathname: string): string | null => (here(pathname) === '' ? HOME : activeNavPath(pathname, SITE_NAV));

/** A video, or a pass being watched: the player has the window. */
export const isWatchPath = (pathname: string) => /^\/(video|watch)\/[^/]+$/.test(here(pathname));

/** A pass on sale, and just paid. */
const isPassPath = (pathname: string) => /^\/(p\/[^/]+|pay\/success)$/.test(here(pathname));

const isChannelPath = (pathname: string) => /^\/channel\/[^/]+$/.test(here(pathname));

/** A page that opens on pictures, from edge to edge of the window. */
export const isStagePath = (pathname: string) => ['', DISCOVER, CHANNELS, SUBSCRIPTIONS].includes(here(pathname)) || isWatchPath(pathname) || isChannelPath(pathname) || isPassPath(pathname);

/** The page's name, for the browser tab. A video, a channel, a pass and a search name themselves. */
export function siteTitle(pathname: string): string | undefined {
  const address = here(pathname);
  return SITE_NAV.find(({ path }) => path !== HOME && path === address)?.label;
}
