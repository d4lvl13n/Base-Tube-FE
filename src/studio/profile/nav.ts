import { Compass, History, House, ShieldCheck, Ticket, Trophy, Tv, UserPlus, UserRound } from 'lucide-react';
import { profile } from '../copy/profile';
import { activeNavPath, type NavItem } from '../shell/nav';

export const PROFILE = '/profile';
export const MY_PASSES = '/profile/passes';
export const POINTS = '/profile/points';
export const SECURITY = '/profile/settings';

const own = (path: string, label: string, icon: NavItem['icon']): NavItem => ({ path, label, icon, owns: [path] });

const account: NavItem = { path: PROFILE, label: profile.nav.profile, icon: UserRound, owns: [] };
const passes = own(MY_PASSES, profile.nav.passes, Ticket);
const history = own('/profile/history', profile.nav.history, History);
/** The email, the password and the devices of an account: a wallet has none. */
const security = own(SECURITY, profile.nav.security, ShieldCheck);

const everyone: readonly NavItem[] = [
  account,
  passes,
  history,
  own(POINTS, profile.nav.points, Trophy),
  own('/profile/invite', profile.nav.invite, UserPlus),
];

export const profileNav = (byEmail: boolean): readonly NavItem[] => (byEmail ? [...everyone, security] : everyone);

/** The phone's bar. */
export const PROFILE_TABS: readonly NavItem[] = [
  { ...account, label: profile.tabs.profile },
  { ...passes, label: profile.tabs.passes },
  { ...history, label: profile.tabs.history },
];

/** The way back to the rest of the site. */
export const SITE_NAV: readonly NavItem[] = [
  { path: '/', label: profile.nav.home, icon: House, owns: [] },
  own('/discover', profile.nav.discover, Compass),
  own('/subscribed', profile.nav.subscriptions, Tv),
];

/** The entry an address belongs to. The profile owns its own address only, not the pages under it. */
export const activeProfilePath = (pathname: string): string | null =>
  pathname.replace(/\/$/, '') === PROFILE ? PROFILE : activeNavPath(pathname, profileNav(true));

/** The page's name, for the browser tab. */
export const profileTitle = (pathname: string): string | undefined => {
  const active = activeProfilePath(pathname);
  return profileNav(true).find((item) => item.path === active)?.label;
};
