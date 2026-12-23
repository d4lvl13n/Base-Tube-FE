/** What the server takes for the thumbnail of a video. */
export const THUMBNAIL_TYPES = 'image/png,image/jpeg,image/webp';
const MAX_BYTES = 3 * 1024 * 1024;
/** Twice what the largest player shows of it. */
const MAX_WIDTH = 1920;

export type ThumbnailProblem = 'wrongImage' | 'largeImage' | 'imageLost';
export class ThumbnailFileError extends Error {
  constructor(readonly problem: ThumbnailProblem) { super(problem); }
}

/** The same image, smaller: the server would refuse a photo straight from a camera. */
async function smaller(image: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(image);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const made = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!made) throw new Error('No image');
  return made;
}

/** A chosen image, as a file the server takes. */
export async function thumbnailFile(image: Blob): Promise<File> {
  if (!THUMBNAIL_TYPES.split(',').includes(image.type)) throw new ThumbnailFileError('wrongImage');
  let sent = image;
  if (image.size > MAX_BYTES) {
    try { sent = await smaller(image); } catch { throw new ThumbnailFileError('largeImage'); }
    if (sent.size > MAX_BYTES) throw new ThumbnailFileError('largeImage');
  }
  return new File([sent], `thumbnail.${sent.type.split('/')[1]}`, { type: sent.type });
}

/** A thumbnail made with AI, taken from its address. */
export async function thumbnailFrom(url: string): Promise<File> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    return await thumbnailFile(await response.blob());
  } catch (failure) {
    throw failure instanceof ThumbnailFileError ? failure : new ThumbnailFileError('imageLost');
  }
}
