/** What the creator drops: images are used as they are, a video is opened to pick its frames. */
export const imagesIn = (list: DataTransfer | null) => Array.from(list?.files ?? []).filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
/** The type is missing for a format the computer does not know: the player will say if it can open it. */
export const filmIn = (list: DataTransfer | null) => Array.from(list?.files ?? []).find((file) => file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv|avi)$/i.test(file.name));

const LONGEST_SIDE = 3840;
/** Under the server's limit for one image. */
const MAX_BYTES = 9.5 * 1024 * 1024;

const jpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/jpeg', quality));

/** The image a player shows now, at the video's own size, as a file. */
export async function still(video: HTMLVideoElement, name: string, time: number): Promise<File> {
  const { videoWidth: width, videoHeight: height } = video;
  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const pen = canvas.getContext('2d');
  if (!pen || !width || !height) throw new Error('No image');
  pen.drawImage(video, 0, 0, canvas.width, canvas.height);
  let blob = await jpeg(canvas, 0.92);
  if (blob.size > MAX_BYTES) blob = await jpeg(canvas, 0.75);
  return new File([blob], `${name.replace(/\.[^.]+$/, '').slice(0, 80)} ${time.toFixed(1)}s.jpg`, { type: 'image/jpeg' });
}

/** Draws a player's image so that it fills one tile of a row, its middle kept. */
export function cover(pen: CanvasRenderingContext2D, video: HTMLVideoElement, left: number, width: number, height: number) {
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const [w, h] = [width / scale, height / scale];
  pen.drawImage(video, (video.videoWidth - w) / 2, (video.videoHeight - h) / 2, w, h, left, 0, width, height);
}
