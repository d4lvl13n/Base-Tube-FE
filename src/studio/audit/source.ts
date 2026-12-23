import { isValidYouTubeUrl } from '../../api/ctr';
import { auditReference } from '../../utils/studioAudit';
import { studioVideoId } from '../../utils/studioEntry';
import { audit } from '../copy/audit';
import { files } from '../copy/files';

/** The thumbnail to audit: a file, a YouTube video, or the address of an image. */
export type AuditSource =
  | { kind: 'file'; file: File }
  | { kind: 'youtube'; url: string; videoId: string }
  | { kind: 'image'; url: string };

export type SourceReading = { source: AuditSource } | { error: string };

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE = 10 * 1024 * 1024;
/** The server takes 10 MB of text, and an image grows by a third when written as text. */
const MAX_SENT = 7_500_000;

export function readFile(file: File): SourceReading {
  if (!IMAGE_TYPES.includes(file.type)) return { error: audit.source.wrongType };
  if (file.size > MAX_FILE) return { error: files.imageTooLarge };
  return { source: { kind: 'file', file } };
}

/** What a pasted link points to. Every shape of YouTube link is read, `youtube.com/live/…` included. */
export function readLink(text: string): SourceReading {
  const value = text.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return { error: audit.source.notALink };
  }
  if (!url.hostname.includes('.') && url.hostname !== 'localhost') return { error: audit.source.notALink };
  if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(url.hostname)) {
    const videoId = studioVideoId(url.searchParams.get('v')) ?? studioVideoId(url.pathname.split('/').filter(Boolean).pop() ?? null);
    if (!videoId) return { error: audit.source.noVideo };
    return { source: { kind: 'youtube', url: isValidYouTubeUrl(value) ? value : `https://www.youtube.com/watch?v=${videoId}`, videoId } };
  }
  return { source: { kind: 'image', url: /^https?:\/\//i.test(value) ? value : url.href } };
}

/** The sharpest picture YouTube has. A missing size answers with a small grey one, 120 pixels wide. */
export async function youtubePreview(videoId: string): Promise<string> {
  const address = (size: string) => `https://i.ytimg.com/vi/${videoId}/${size}.jpg`;
  for (const size of ['maxresdefault', 'hq720']) {
    const found = await new Promise<boolean>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth > 120);
      image.onerror = () => resolve(false);
      image.src = address(size);
    });
    if (found) return address(size);
  }
  return address('mqdefault');
}

/** A file too heavy for the server is sent as a smaller copy; the audit reads it at a smaller size anyway. */
export async function sendable(file: File): Promise<File> {
  if (file.size <= MAX_SENT) return file;
  const url = URL.createObjectURL(file);
  try {
    return await auditReference(url);
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
