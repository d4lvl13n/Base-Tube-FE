import type { StudioOperation } from '../types/thumbnailStudio';

export function generationProgress(operation: StudioOperation) {
  const items = operation.items;
  if (!items.length || items.some(item => item.action !== 'generate')) return null;
  const ready = items.filter(item => item.state === 'succeeded').length;
  const active = items.filter(item => !['succeeded', 'failed'].includes(item.state));
  const has = (state: string) => active.some(item => item.state === state);
  const stage = operation.state !== 'running' ? ''
    : has('outcome_unknown') ? 'Checking for a result'
    : has('dispatching') ? 'Creating images'
    : has('finalizing') ? 'Saving images'
    : has('preparing') ? 'Preparing concepts'
    : has('queued') ? 'Waiting to start' : 'In progress';
  return { ready, total: items.length, stage, label: `${ready} of ${items.length} ready` };
}

// Only generations explicitly started in this tab, never historical reads, quotes or assists.
export type StudioGeneration = { projectId: string; operationId: string; at: number };
export const GENERATION_CHANGED = 'thumbnail-studio:generations-changed';
const key = (account: string) => `thumbnail-studio:generations:v1:${account}`;
const valid = (id: unknown) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
export const GENERATION_TTL = 2 * 60 * 60 * 1000;

export function pendingGenerations(account: string): StudioGeneration[] {
  if (account === 'anonymous') return [];
  try {
    const list = JSON.parse(sessionStorage.getItem(key(account)) || '[]');
    const now = Date.now();
    return list.filter((item: StudioGeneration) => item && valid(item.operationId) && valid(item.projectId)
      && Number.isFinite(item.at) && item.at <= now && now - item.at < GENERATION_TTL).slice(-3);
  } catch { return []; }
}

function persist(account: string, list: StudioGeneration[]) {
  try {
    if (list.length) sessionStorage.setItem(key(account), JSON.stringify(list));
    else sessionStorage.removeItem(key(account));
    window.dispatchEvent(new Event(GENERATION_CHANGED));
  } catch { /* The project still owns its operation and results. */ }
}

export function followGeneration(account: string, projectId: string, operationId: string) {
  if (account === 'anonymous' || !valid(projectId) || !valid(operationId)) return;
  const others = pendingGenerations(account).filter(item => item.projectId !== projectId);
  persist(account, [...others.slice(-2), { projectId, operationId, at: Date.now() }]);
}

export function dismissGeneration(account: string, operationId: string) {
  const list = pendingGenerations(account);
  if (list.some(item => item.operationId === operationId))
    persist(account, list.filter(item => item.operationId !== operationId));
}
