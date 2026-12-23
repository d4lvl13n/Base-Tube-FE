/** One view of one video by the signed-in person: the same video comes back at each view. */
export interface WatchHistoryEntry {
  id: number;
  video_id: number;
  /** In seconds. */
  durationWatched: number;
  completed: boolean;
  createdAt: string;
  /** Missing when the video was deleted. */
  video?: {
    id: number;
    title: string | null;
    thumbnail_url?: string | null;
    duration: number | null;
    channel?: { id: number; name: string } | null;
  } | null;
}
