import type { GalleryId, GalleryThumbnail } from '../../api/galleryThumbnails';
import { library } from '../copy/library';
import type { ThumbShape } from '../ui';

export type LibraryImage = GalleryThumbnail;
export type ImageId = GalleryId;
export type ImageFormat = 'all' | 'video' | 'short';
export type ImageOrder = 'newest' | 'oldest';

export interface ImageFilter {
  search: string;
  format: ImageFormat;
  order: ImageOrder;
}

/** A Short is taller than wide. Older images name their size in words. */
export function imageShape(size?: string | null): ThumbShape {
  const [, width, height] = /^(\d+)\s*x\s*(\d+)$/i.exec(size ?? '') ?? [];
  if (width) return Number(height) > Number(width) ? 'portrait' : 'landscape';
  return /short|tiktok|portrait/i.test(size ?? '') ? 'portrait' : 'landscape';
}

/** The old editor's instruction to the image model. */
export const EDIT_INSTRUCTION = /^Apply the requested image changes\b/i;

/** What the creator typed, on images made before projects. */
export const ownWords = ({ prompt, studio }: { prompt?: string | null; studio?: boolean }) => (studio || !prompt || EDIT_INSTRUCTION.test(prompt) ? '' : prompt);

/** The video an image was made for, or the creator's own words. Never what was sent to the image model. */
export function imageTitle(image: { title?: string | null; prompt?: string | null; studio?: boolean }): string {
  return image.title || ownWords(image) || library.images.untitled;
}

/** The server gives images newest first; a filter needs every page before its answer is complete. */
export const needsEveryImage = ({ search, format, order }: ImageFilter) => Boolean(search.trim()) || format !== 'all' || order !== 'newest';

export function filterImages(images: readonly LibraryImage[], { search, format, order }: ImageFilter): LibraryImage[] {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const kept = images.filter((image) => {
    if (format !== 'all' && (imageShape(image.size) === 'portrait') !== (format === 'short')) return false;
    const text = `${image.title ?? ''} ${ownWords(image)}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return order === 'oldest' ? kept.reverse() : kept;
}
