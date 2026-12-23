import api from './index';
import { fileName, sentFileName } from '../studio/fileName';
import type { ThumbnailEditing } from '../types/thumbnail';

/** A number, or the id of the saved version for a composition. */
export type GalleryId = number | string;

export interface GalleryThumbnail {
  editing?: ThumbnailEditing;
  id: GalleryId;
  thumbnailUrl: string;
  prompt: string;
  /** A Studio image: the name of its project (the video it was made for). */
  title?: string | null;
  size: string;
  quality: string | null;
  style: string | null;
  downloadCount: number;
  createdAt: string;
  /** Null for a Studio image: those are private. */
  shareUrl: string | null;
  /** A Studio output: it belongs to a project, so it cannot be shared or deleted from the gallery. */
  studio?: boolean;
  /** A composition says which project it is in. */
  projectId?: string;
}

const VERSION = /^[0-9a-f-]{36}$/i;
/** The file of an image: a composition's comes from its saved version. */
const fileOf = (id: GalleryId) => (VERSION.test(String(id))
  ? `/api/v1/thumbnail-studio/versions/${id}/export?format=png&size=original`
  : `/api/v1/users/me/thumbnails/${encodeURIComponent(String(id))}/download`);

/** The name the server gives an image that no project made: it says nothing of what it shows. */
const UNNAMED = /^ai-thumbnail-\d+\./;

/** Downloads one of the account's own images, Studio outputs included. */
export async function downloadGalleryThumbnail(thumbnailId: GalleryId, title = ''): Promise<void> {
  const response = await api.get<Blob>(fileOf(thumbnailId), { responseType: 'blob' });
  const type = response.data.type || '';
  const extension = type.includes('webp') ? 'webp' : type.includes('jpeg') ? 'jpg' : 'png';
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  const sent = sentFileName(response.headers);
  link.download = sent && !UNNAMED.test(sent) ? sent : fileName(title, extension, 'thumbnail', `image ${thumbnailId}`);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 100);
}
