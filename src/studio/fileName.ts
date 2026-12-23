/** A video title as the name of its file: "How I built a cabin.png". */
export function fileName(title: string, extension: string, fallback = 'thumbnail'): string {
  const clean = title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100).replace(/[. ]+$/, '');
  return `${clean || fallback}.${extension}`;
}
