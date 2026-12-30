import { useEffect, useRef } from 'react';
import { Audio, InterruptionModeIOS } from 'expo-av';
import { API_BASE_URL } from '../lib/client';

interface Sources {
  video_url?: string | null;
  video_urls?: Record<string, string | null | undefined> | null;
  video_path?: string | null;
}

const ORDER = ['720p', '480p', '1080p', '360p', '240p'];

/** The file the player reads: a light one first, and the original only when there is no other. */
export function playableUrl(video?: Sources | null): string | null {
  const urls = video?.video_urls ?? {};
  const found = ORDER.map((quality) => urls[quality]).find(Boolean) ?? Object.values(urls).find(Boolean) ?? video?.video_url;
  if (found) return found;
  return video?.video_path ? `${API_BASE_URL}/${video.video_path}` : null;
}

/** Pages of videos stack: the sound goes back to normal only when the last player is gone. */
let players = 0;

/** A video is heard even when the phone is on silent, and it stops the music of another app. */
export function useSound() {
  useEffect(() => {
    players += 1;
    if (players === 1) void Audio.setAudioModeAsync({ playsInSilentModeIOS: true, interruptionModeIOS: InterruptionModeIOS.DoNotMix }).catch(() => undefined);
    return () => {
      players -= 1;
      if (players === 0) void Audio.setAudioModeAsync({ playsInSilentModeIOS: false, interruptionModeIOS: InterruptionModeIOS.MixWithOthers }).catch(() => undefined);
    };
  }, []);
}

/** The address of a file works for 24 hours. A video read longer ago than this is read again first. */
export const ADDRESS_LIFE_MS = 12 * 60 * 60 * 1000;

/** The address of a file is signed again at each read. The one that is playing is kept. */
export function useKeptUrl(id: string, video?: Sources | null): string | null {
  const kept = useRef<{ id: string; url: string | null }>({ id, url: null });
  if (kept.current.id !== id) kept.current = { id, url: null };
  kept.current.url ??= playableUrl(video);
  return kept.current.url;
}
