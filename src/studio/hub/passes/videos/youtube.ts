/** A video chosen for a pass, before the server takes it. */
export interface ChosenVideo {
  /** YouTube's own id. */
  id: string;
  url: string;
  /** Empty when YouTube did not say it: the server then asks again. */
  title: string;
  /** What it is about, in the creator's words. */
  description?: string;
  /** Chosen by its link: its title can be written here. */
  pasted?: boolean;
}

/** The server never gives the link of a video in a pass; the address of its YouTube image still says which one it is. */
export const youtubeIdOf = (thumbnail: string | null | undefined): string | null =>
  thumbnail?.match(/\/vi(?:_webp)?\/([\w-]{11})\//)?.[1] ?? null;
