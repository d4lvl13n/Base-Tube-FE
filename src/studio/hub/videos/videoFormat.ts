import type { VideoStatus } from '../../../types/video';

/** The video can be watched, so it can be public. */
export const isPlayable = (status?: VideoStatus): boolean => status === 'processed' || status === 'completed';

/** Still being processed, or processing failed. The server's "processing" filter means the same three. */
export const isUnfinished = (status?: VideoStatus): boolean => status === 'pending' || status === 'processing' || status === 'failed';
