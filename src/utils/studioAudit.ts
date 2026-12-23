import { studioVideoId } from './studioEntry';

/** Only the comparison image and topic stay with the brief in this tab.
 * The selected advice is normal, editable visual direction. */
export interface StudioAuditSource {
  niche: string;
  videoId?: string;
  image?: string;
  missingImage?: boolean;
}

const MAX_PREVIEW = 650_000;
const IMAGE_WAIT = 15_000;
const raster = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/i;

function safeImage(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > MAX_PREVIEW) return;
  if (raster.test(value)) return value;
  if (value.length > 4096) return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Invalid or expired local reference. */ }
}

export function cleanAuditSource(value?: StudioAuditSource): StudioAuditSource | undefined {
  if (!value || typeof value.niche !== 'string') return;
  const image = safeImage(value.image);
  return {
    niche: value.niche.trim().slice(0, 100),
    videoId: typeof value.videoId === 'string' ? studioVideoId(value.videoId) || undefined : undefined,
    image,
    missingImage: !image && Boolean(value.image || value.missingImage),
  };
}

// A full upload can exceed sessionStorage. Keep a bounded, metadata-free copy.
// Remote URLs are rasterized only on explicit attachment, without credentials.
async function imageCanvas(src: string) {
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.crossOrigin = 'anonymous';
  img.src = src;
  // An address that never answers must not hold the creator.
  await Promise.race([img.decode(), new Promise((_, reject) => { window.setTimeout(() => reject(new Error('Image unavailable')), IMAGE_WAIT); })]);
  const scale = Math.min(1, 1280 / img.naturalWidth, 1280 / img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image unavailable');
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function auditPreview(src: string): Promise<string | undefined> {
  if (!src.startsWith('data:') && !src.startsWith('blob:')) return safeImage(src);
  try {
    const canvas = await imageCanvas(src);
    return safeImage(canvas.toDataURL('image/jpeg', 0.88)) || safeImage(canvas.toDataURL('image/jpeg', 0.65));
  } catch { return safeImage(src); }
}

/** A copy of the audited image to upload, and its shape. */
export async function auditImage(src: string): Promise<{ file: File; portrait: boolean }> {
  const canvas = await imageCanvas(src);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Image unavailable');
  return { file: new File([blob], 'reviewed-thumbnail.jpg', { type: blob.type }), portrait: canvas.height > canvas.width };
}

export const auditReference = async (src: string): Promise<File> => (await auditImage(src)).file;
