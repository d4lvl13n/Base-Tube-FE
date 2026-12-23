/** The video id of a YouTube address written alone or inside a sentence, and the words around it. Or null. */
export function youtubeLink(value: string): { id: string; alone: boolean; words: string } | null {
  const match = /(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])[^\s]*/i.exec(value);
  if (!match) return null;
  const words = value.replace(match[0], ' ').replace(/\s+/g, ' ').trim();
  return { id: match[1], alone: !words, words };
}

const YOUTUBE = /^[("'“]*(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be)(?:[/?#]|$)/i;
const VIDEO_PATH = /youtube\.com\/(?:watch|shorts|live|embed)|youtu\.be\//i;

/** A YouTube address that leads to no video: cut short, or something else than a video written alone. */
export function brokenYoutubeLink(value: string): boolean {
  if (youtubeLink(value)) return false;
  const words = value.trim().split(/\s+/);
  const address = words.find((word) => YOUTUBE.test(word));
  return Boolean(address) && (words.length === 1 || VIDEO_PATH.test(address!));
}
