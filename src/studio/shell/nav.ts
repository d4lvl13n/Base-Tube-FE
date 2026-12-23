import type { LucideIcon } from 'lucide-react';
import { ImagePlus, Images, ScanSearch, Settings } from 'lucide-react';
import { shell } from '../copy/shell';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Every address that belongs to this entry, with all that is under it. */
  owns: readonly string[];
}

export interface StudioNavItem extends NavItem {
  /** Needs an account. */
  requiresAuth: boolean;
}

/** The four places of the Studio. Addresses are the ones people already bookmarked. */
export const STUDIO_NAV: readonly StudioNavItem[] = [
  { path: '/ai-thumbnails/generate', label: shell.nav.create, icon: ImagePlus, requiresAuth: false, owns: ['/ai-thumbnails/generate'] },
  { path: '/ai-thumbnails/projects', label: shell.nav.library, icon: Images, requiresAuth: true, owns: ['/ai-thumbnails/projects', '/ai-thumbnails/gallery'] },
  { path: '/ai-thumbnails/audit', label: shell.nav.audits, icon: ScanSearch, requiresAuth: false, owns: ['/ai-thumbnails/audit', '/ai-thumbnails/channel-audit', '/ai-thumbnails/history'] },
  { path: '/ai-thumbnails/settings', label: shell.nav.settings, icon: Settings, requiresAuth: true, owns: ['/ai-thumbnails/settings', '/ai-thumbnails/projects/profiles', '/ai-thumbnails/pricing', '/ai-thumbnails/billing'] },
];

const owns = (prefix: string, pathname: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** The entry an address belongs to: the longest address that contains it. */
export function activeNavPath(pathname: string, items: readonly NavItem[] = STUDIO_NAV): string | null {
  const here = pathname.replace(/\/$/, '');
  let best: { path: string; length: number } | null = null;
  for (const item of items) for (const prefix of item.owns) {
    if (owns(prefix, here) && (!best || prefix.length > best.length)) best = { path: item.path, length: prefix.length };
  }
  return best?.path ?? null;
}

/** A project's workspace takes the whole window: its own bars replace the phone's. */
export const isWorkspacePath = (pathname: string) =>
  /^\/ai-thumbnails\/projects\/(?!profiles\/?$|compose\/?$|batch\/?$)[^/]+\/?$/.test(pathname);
