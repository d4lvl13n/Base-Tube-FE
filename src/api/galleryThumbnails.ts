import api from './index';
import { fileName } from '../studio/fileName';
import type { ThumbnailEditing } from '../types/thumbnail';

export interface GalleryThumbnail {
  editing?: ThumbnailEditing;
  id: number;
  thumbnailUrl: string;
  prompt: string;
  /** A Studio image: the name of its project (the video it was made for). */
  title?: string | null;
  size: string;
  quality: string;
  style: string;
  downloadCount: number;
  createdAt: string;
  /** Null for a Studio image: those are private. */
  shareUrl: string | null;
  /** A Studio output: it belongs to a project, so it cannot be shared or deleted from the gallery. */
  studio?: boolean;
}

/** Downloads one of the account's own images, Studio outputs included (`/api/v1/users/me/thumbnails/:id/download`). */
export async function downloadGalleryThumbnail(thumbnailId: string | number, title = ''): Promise<void> {
  const response = await api.get<Blob>(`/api/v1/users/me/thumbnails/${encodeURIComponent(String(thumbnailId))}/download`, { responseType: 'blob' });
  const type = response.data.type || '';
  const extension = type.includes('webp') ? 'webp' : type.includes('jpeg') ? 'jpg' : 'png';
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName(title, extension, `thumbnail-${thumbnailId}`);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 100);
}
