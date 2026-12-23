export const CHANNELS = '/creator-hub/channels';
/** A channel's settings, by its id or its handle. */
export const settingsOf = (channel: string | number) => `${CHANNELS}/${encodeURIComponent(String(channel))}`;
export const publicPageOf = (handle: string) => `/channel/${handle}`;
