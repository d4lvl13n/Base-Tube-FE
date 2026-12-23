import type { Pass } from '../types/pass';

/** The page where anyone sees a pass and buys it. */
export const publicPassPath = (pass: Pass): string => `/p/${pass.slug || pass.id}`;

/** The picture of its first video stands for a pass. */
export const passImage = (pass: Pass): string => pass.videos?.[0]?.thumbnail_url || '/assets/Content-pass.webp';
