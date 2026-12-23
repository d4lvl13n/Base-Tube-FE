import { ADD_VIDEOS } from '../nav';
import type { HubVideo } from './types';

/** The page where people watch it. */
export const watchPage = (id: number) => `/video/${id}`;
export const draftOf = ({ creator_draft_id: draftId }: HubVideo) => (draftId ? `${ADD_VIDEOS}/${encodeURIComponent(draftId)}` : null);

/** Not published yet: that is done from its draft, the server refuses it from anywhere else. */
export const isDraft = (video: HubVideo): boolean => Boolean(video.creator_draft_id) && !video.is_public;
