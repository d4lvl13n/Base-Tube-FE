import { safeStorage } from '../../utils/storage';

/** What a creator set for a video among several: how many to create, and the thumbnails to download. */
export interface KeptChoice {
  count?: number;
  /** `work`: the creation these ticks were made after. A newer one brings its own results. */
  picked?: { ids: string[]; work: string | null };
}
export type KeptChoices = Record<string, KeptChoice>;

const LIMIT = 50;
const keyOf = (account: string) => `bt.studio.batch:${account}`;

export function readChoices(account: string): KeptChoices {
  try {
    const value: unknown = JSON.parse(safeStorage.get(keyOf(account)) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as KeptChoices) : {};
  } catch {
    return {};
  }
}

/** The last ones changed are kept, so the list never grows for ever. */
export function saveChoice(account: string, current: KeptChoices, projectId: string, change: KeptChoice): KeptChoices {
  // Another tab may have changed other videos since.
  const { [projectId]: old, ...others } = { ...readChoices(account), ...current };
  const next = Object.fromEntries([...Object.entries(others), [projectId, { ...old, ...change }] as const].slice(-LIMIT));
  safeStorage.set(keyOf(account), JSON.stringify(next));
  return next;
}
