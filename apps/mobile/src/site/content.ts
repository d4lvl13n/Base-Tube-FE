import { API_BASE_URL } from '../lib/client';
import { ownPicture } from '../ui/Picture';

/** What the pages read of a channel: every list of the server sends at least this. */
export interface SiteChannel {
  id: number | string;
  name: string;
  handle?: string | null;
  description?: string | null;
  subscribers_count?: number;
  videos_count?: number;
  createdAt?: string;
  ownerProfileImage?: string | null;
  channel_image_url?: string | null;
  channel_image_path?: string | null;
  user?: { username?: string | null; profile_image_url?: string | null } | null;
  /** The featured videos name its owner this way. */
  owner?: { username?: string | null; profile_image_url?: string | null } | null;
}

/** What the pages read of a video. */
export interface SiteVideo {
  id: number | string;
  title?: string | null;
  description?: string | null;
  duration?: number | null;
  views_count?: number | null;
  thumbnail_url?: string | null;
  thumbnail_path?: string | null;
  createdAt?: string;
  /** The featured videos write their date this way. */
  created_at?: string;
  channel?: SiteChannel | null;
}

const address = (path?: string | null): string | undefined => (!path ? undefined : /^https?:/i.test(path) ? path : `${API_BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`);

/** The picture of a video, undefined when it has none yet. */
export const coverOf = ({ thumbnail_url: url, thumbnail_path: path }: Pick<SiteVideo, 'thumbnail_url' | 'thumbnail_path'>): string | undefined => address(url) ?? address(path);

/** The wide image of a channel. */
export const bannerOf = ({ channel_image_url: url, channel_image_path: path }: SiteChannel): string | undefined => address(url) ?? address(path);

const ownerOf = ({ ownerProfileImage, user, owner }: SiteChannel) => address(ownPicture(ownerProfileImage) ?? ownPicture(user?.profile_image_url) ?? ownPicture(owner?.profile_image_url));

/** The face of a channel: its owner's picture. Its own image is a banner, too wide for a round. */
export const faceOf = (channel: SiteChannel): string | undefined => ownerOf(channel) ?? bannerOf(channel);
/** Where the banner is already shown, it is not said twice. */
export const ownFaceOf = ownerOf;

export const publishedOn = ({ createdAt, created_at }: SiteVideo) => createdAt ?? created_at;

export const videoHref = ({ id }: Pick<SiteVideo, 'id'>) => `/video/${id}` as const;
/** A channel without a handle is still found by its number. */
export const channelKey = ({ id, handle }: Pick<SiteChannel, 'id' | 'handle'>) => String(handle || id);
export const channelHref = (channel: Pick<SiteChannel, 'id' | 'handle'>) => `/channel/${encodeURIComponent(channelKey(channel))}` as const;

/** Each item once, without those already `shown`: a list read page by page repeats one when something new arrives in between. */
export function once<T extends { id: number | string }>(items: readonly T[], shown: ReadonlyArray<number | string> = []): T[] {
  const seen = new Set(shown.map(String));
  return items.filter((item) => item?.id != null && !seen.has(String(item.id)) && Boolean(seen.add(String(item.id))));
}
