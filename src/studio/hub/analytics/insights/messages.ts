import { hubAnalytics } from '../../../copy/hubAnalytics';

const words = hubAnalytics.insights;

/** What a guess rests on, in words. A bare number points to a video: a person cannot read it. */
export const sourceNames = (keys: readonly string[]): string[] =>
  Array.from(new Set(keys.filter((key) => !/^\d+$/.test(key)).map((key) => words.sources[key] ?? key.replace(/_/g, ' '))));

/** Why a request for insights failed, in our words: never the server's or the browser's. */
export function failureMessage(error: Error, fallback: string): string {
  const { response } = error as Error & { response?: { status?: number; data?: { error?: { code?: string } } } };
  if (response?.status !== 429) return fallback;
  return response.data?.error?.code === 'CHANNEL_INSIGHTS_RATE_LIMIT_EXCEEDED' ? words.tooFast : words.limit;
}
