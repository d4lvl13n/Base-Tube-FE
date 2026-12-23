import type { Channel } from '../../types/channel';
import type { Video } from '../../types/video';
import { ownPicture } from '../ui';

/** What the public pages read of a channel: every list of the server sends at least this. */
export type SiteChannel = Pick<Channel, 'id' | 'name'> & Partial<Pick<Channel, 'subscribers_count' | 'ownerProfileImage'>> & {
  handle?: string | null;
  channel_image_url?: string | null;
  user?: { username?: string | null; profile_image_url?: string | null } | null;
  /** The featured videos name its owner this way. */
  owner?: { username?: string | null; profile_image_url?: string | null } | null;
};

/** What the public pages read of a video. */
export type SiteVideo = Pick<Video, 'id' | 'title'> & Partial<Pick<Video, 'duration' | 'views_count' | 'thumbnail_url' | 'thumbnail_urls' | 'createdAt'>> & {
  /** The featured videos write their date this way. */
  created_at?: string;
  channel?: SiteChannel | null;
};

export const videoAddress = ({ id }: Pick<SiteVideo, 'id'>) => `/video/${id}`;
export const publishedOn = ({ createdAt, created_at }: Pick<SiteVideo, 'createdAt' | 'created_at'>) => createdAt ?? created_at;

/** A channel without a handle is still found by its number. */
export const channelAddress = ({ id, handle }: Pick<SiteChannel, 'id' | 'handle'>) => `/channel/${handle || id}`;

/** The face of a channel: its owner's picture. Its own image is a banner, too wide for a round. */
export const faceOf = ({ ownerProfileImage, user, owner, channel_image_url: banner }: SiteChannel): string | undefined =>
  ownPicture(ownerProfileImage) || ownPicture(user?.profile_image_url) || ownPicture(owner?.profile_image_url) || banner || undefined;

/** Each item once, without those already `shown`: a list read page by page repeats one when something new arrives in between. */
export function once<T extends { id: number | string }>(items: readonly T[], shown: ReadonlyArray<number | string> = []): T[] {
  const seen = new Set<number | string>(shown);
  return items.filter((item) => item?.id != null && !seen.has(item.id) && Boolean(seen.add(item.id)));
}
