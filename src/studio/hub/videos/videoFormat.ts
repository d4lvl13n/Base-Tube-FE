import type { Video, VideoStatus } from '../../../types/video';

/** H:MM:SS or M:SS. */
export const formatDuration = (seconds?: number): string => {
  if (!seconds) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = (total % 60).toString().padStart(2, '0');
  return hours > 0 ? `${hours}:${minutes.toString().padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
};

/** The video can be watched, so it can be public. */
export const isPlayable = (status?: VideoStatus): boolean => status === 'processed' || status === 'completed';

/** Still being processed, or processing failed. The server's "processing" filter means the same three. */
export const isUnfinished = (status?: VideoStatus): boolean => status === 'pending' || status === 'processing' || status === 'failed';

/** The picture of a video, undefined when it has none yet. */
export const coverOf = ({ thumbnail_url: url, thumbnail_urls: sizes }: Pick<Video, 'thumbnail_url' | 'thumbnail_urls'>): string | undefined =>
  url || sizes?.medium || sizes?.large || sizes?.small || sizes?.original || undefined;
