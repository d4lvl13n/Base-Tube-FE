import { hubAnalytics } from '../../../copy/hubAnalytics';

const words = hubAnalytics.insights;

/** What a guess rests on, in words. A bare number points to a video: a person cannot read it. */
export const sourceNames = (keys: readonly string[]): string[] =>
  Array.from(new Set(keys.filter((key) => !/^\d+$/.test(key)).map((key) => words.sources[key] ?? key.replace(/_/g, ' '))));

/**
 * Why a request for insights failed. When a limit is reached only the server knows which one, and
 * its answer says so. Anything else gets our words, never the browser's.
 */
export function failureMessage(error: Error, fallback: string): string {
  const { response } = error as Error & { response?: { status?: number; data?: { message?: string; error?: { message?: string } } } };
  if (response?.status !== 429) return fallback;
  return response.data?.message ?? response.data?.error?.message ?? words.limit;
}
