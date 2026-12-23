import { thumbnailApi } from '../../../api/thumbnail';
import { fileName } from '../../fileName';

/** Saves a public thumbnail as a file of its own type. The server counts the download. */
export async function downloadThumbnail(id: string): Promise<void> {
  const image = await thumbnailApi.downloadThumbnail(encodeURIComponent(id)) as Blob;
  const type = image.type.includes('png') ? 'png' : image.type.includes('jpeg') ? 'jpg' : 'webp';
  const url = URL.createObjectURL(image);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName('', type, `thumbnail-${id}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser has not read it yet when the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 100);
}
