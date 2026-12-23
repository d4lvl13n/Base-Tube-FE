/** A video title as the name of its file: "How I built a cabin.png". `mark` tells two files of one title apart. */
export function fileName(title: string, extension: string, fallback = 'thumbnail', mark = ''): string {
  const clean = title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100).replace(/[. ]+$/, '');
  return `${clean || fallback}${mark && `, ${mark}`}.${extension}`;
}

/** The name the server gave to a file: the same for the same image, wherever it is downloaded. */
export function sentFileName(headers: unknown): string | null {
  const value = (headers as Record<string, unknown> | undefined)?.['content-disposition'];
  if (typeof value !== 'string') return null;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(value)?.[1];
  try { if (encoded) return decodeURIComponent(encoded); } catch { /* the plain name follows */ }
  return /filename="([^"]+)"/i.exec(value)?.[1] ?? null;
}
