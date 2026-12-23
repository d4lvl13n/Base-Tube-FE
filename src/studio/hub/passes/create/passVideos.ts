import type { PassVideo } from '../../../../types/pass';
import { videoIdOf, type VideoRow } from './types';

/** A video of the pass on screen: chosen here, or already on the server (which never gives its link back). */
export interface ShownVideo {
  key: string;
  title: string;
  thumbnail?: string;
  /** Seconds. */
  duration?: number;
}

const thumbnailOf = (row: VideoRow): string | undefined => {
  if (row.thumbnail_url) return row.thumbnail_url;
  const id = videoIdOf(row.value);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : undefined;
};

type Unnamed = (position: number) => string;

export const chosenVideos = (rows: VideoRow[], unnamed: Unnamed): ShownVideo[] =>
  rows.map((row, index) => ({ key: row.value, title: row.title || unnamed(index + 1), thumbnail: thumbnailOf(row), duration: row.duration }));

export const savedVideos = (videos: PassVideo[], unnamed: Unnamed): ShownVideo[] =>
  videos.map((video, index) => ({ key: video.id, title: video.title || unnamed(index + 1), thumbnail: video.thumbnail_url, duration: video.duration }));
