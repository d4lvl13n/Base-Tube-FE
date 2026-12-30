/** YouTube's own player, asked for once: it plays the videos that stay on YouTube. */
interface YouTubeEvent { data: number; target: YouTubePlayer }
export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  getVolume(): number;
  setVolume(volume: number): void;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}
interface YouTubeApi {
  Player: new (place: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    playerVars: Record<string, string | number>;
    events: { onReady: (event: YouTubeEvent) => void; onStateChange: (event: YouTubeEvent) => void; onError: (event: YouTubeEvent) => void };
  }) => YouTubePlayer;
}
type YouTubeWindow = Window & { YT?: Partial<YouTubeApi>; onYouTubeIframeAPIReady?: () => void };

const SCRIPT = 'https://www.youtube.com/iframe_api';
let asked: Promise<YouTubeApi> | null = null;

export function loadYouTube(): Promise<YouTubeApi> {
  const page = window as YouTubeWindow;
  if (page.YT?.Player) return Promise.resolve(page.YT as YouTubeApi);
  asked ??= new Promise<YouTubeApi>((resolve, reject) => {
    const before = page.onYouTubeIframeAPIReady;
    page.onYouTubeIframeAPIReady = () => { before?.(); resolve(page.YT as YouTubeApi); };
    const script = document.createElement('script');
    script.src = SCRIPT;
    // A blocked address can be asked for again.
    script.onerror = () => { script.remove(); asked = null; reject(new Error('YouTube did not load')); };
    document.head.appendChild(script);
  });
  return asked;
}

const clean = (id?: string | null) => id?.split('?')[0].split('&')[0] || null;

/** The number of a video in any address YouTube gives it. */
export function youTubeId(address: string): string | null {
  try {
    const { hostname, pathname, searchParams } = new URL(address);
    const host = hostname.toLowerCase();
    if (host === 'youtu.be') return clean(pathname.slice(1));
    if (!/(^|\.)youtube(-nocookie)?\.com$/.test(host)) return null;
    return pathname.startsWith('/embed/') ? clean(pathname.split('/')[2]) : clean(searchParams.get('v'));
  } catch {
    return null;
  }
}
