import type { Video } from '../../../types/video';

/** A video of the creator's own channel. One made from a draft is published, and gets its thumbnail, from that draft. */
export type HubVideo = Video & { creator_draft_id?: string | null };

export type VideoSortOption = 'newest' | 'oldest' | 'most_viewed' | 'most_liked';

/** `processing` is a status, not a visibility: it stands in the same list because one of the four is chosen at a time. */
export type VideoVisibilityFilter = 'all' | 'public' | 'private' | 'processing';

export interface VideoFilters {
  q: string;
  visibility: VideoVisibilityFilter;
  sort: VideoSortOption;
}

export const DEFAULT_FILTERS: VideoFilters = { q: '', visibility: 'all', sort: 'newest' };

export const hasActiveFilters = ({ q, visibility }: VideoFilters): boolean => q.trim() !== '' || visibility !== 'all';
