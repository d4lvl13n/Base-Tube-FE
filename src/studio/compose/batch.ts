import { studioRetries } from '../../hooks/useStudioOperation';
import type { StudioOperation, StudioOperationItem, StudioProject, StudioProjectSummary, StudioVersion } from '../../types/thumbnailStudio';
import { boardTiles } from '../project/versions';
import type { KeptChoice } from './batchMemory';

/** The server takes three videos at a time. */
export const BATCH_LIMIT = 3;
/** The server puts six images in one file. */
export const DOWNLOAD_LIMIT = 6;
/** Thumbnails shown for a video before the others are asked for. */
export const SHOWN = 4;

/** The videos named in the address: real ids, each once, three at most. */
export const readChosen = (value: string | null) =>
  Array.from(new Set((value || '').split(',').filter((id) => /^[0-9a-f-]{36}$/i.test(id)))).slice(0, BATCH_LIMIT);

export type Gap = 'title' | 'channel';
type Linked = Pick<StudioProjectSummary, 'id' | 'youtubeChannelId'>;

const untitled = (project: StudioProject) => !project.currentRevision.brief.videoTitle.trim();

/** What keeps new thumbnails from being created for this video among the others. */
export function gapOf(project: StudioProject, projects: StudioProject[]): Gap | null {
  return untitled(project) ? 'title' : pairGap(project, projects.filter((other) => !untitled(other)));
}

/** Videos of two channels are not created together: the first one with a known channel sets it. A video without a link goes with any other. */
export function pairGap(project: Linked, others: Linked[]): 'channel' | null {
  if (!project.youtubeChannelId) return null;
  const channel = others.find((other) => other.youtubeChannelId)?.youtubeChannelId;
  return !channel || channel === project.youtubeChannelId ? null : 'channel';
}

const IMAGE_ACTIONS = ['generate', 'edit', 'overlay'];
export const isActive = (item: StudioOperationItem) => !['succeeded', 'failed'].includes(item.state);
const newestFirst = (operations: StudioOperation[]) => operations.slice().sort((a, b) => Date.parse(b.startedAt || '') - Date.parse(a.startedAt || ''));

/** A thumbnail, or the place of one being made. The place keeps its key when the image arrives. */
export type Slot = { key: string; version: StudioVersion } | { key: string; making: StudioOperationItem };

/** How long a finished image may take to show up in its project. */
const ARRIVAL = 30_000;

/** The thumbnails of a video, those of the current work first and in the order they were asked. The others are in the order of its project. */
export function slotsOf(project: StudioProject, operations: StudioOperation[], now = Date.now()): Slot[] {
  const versions = Array.from(new Map([...project.versions, ...(project.selectedVersion ? [project.selectedVersion] : [])].map((version) => [version.id, version])).values());
  const slots: Slot[] = [];
  const placed = new Set<string>();
  for (const operation of newestFirst(operations)) {
    for (const item of operation.items) {
      if (item.projectId !== project.id || !IMAGE_ACTIONS.includes(item.action) || item.state === 'failed') continue;
      const versionId = item.artifact?.kind === 'version' ? item.artifact.versionId : null;
      const version = versions.find((entry) => entry.id === versionId || entry.operationItemId === item.id);
      if (version) {
        if (!placed.has(version.id)) slots.push({ key: item.id, version });
        placed.add(version.id);
      } else if (isActive(item) || operation.state === 'running' || now - Date.parse(operation.finishedAt || '') < ARRIVAL) slots.push({ key: item.id, making: item });
    }
  }
  const others = boardTiles([], versions.filter((version) => !placed.has(version.id)));
  return [...slots, ...others.flatMap(({ key, version }) => (version ? [{ key, version }] : []))];
}

/** The first thumbnails of a video, always with the ones that are ticked. */
export function firstSlots(slots: Slot[], picked: string[]): Slot[] {
  const isPicked = (slot: Slot) => 'version' in slot && picked.includes(slot.version.id);
  const later = slots.slice(SHOWN).filter(isPicked);
  if (!later.length) return slots.slice(0, SHOWN);
  // The last unticked ones give their place, and nothing changes order.
  const spare = slots.slice(0, SHOWN).filter((slot) => !isPicked(slot)).slice(-later.length);
  return slots.filter((slot, index) => (index < SHOWN ? !spare.includes(slot) : later.includes(slot)));
}

const created = (project: StudioProject) => project.versions.filter((version) => version.kind !== 'import');
/** Something was made for this video, here or in its project. */
export const hasResults = (project: StudioProject) => created(project).length > 0;

/** The last creation asked for a video, without the retries of an older one. */
export const lastWork = (projectId: string, operations: StudioOperation[]) =>
  newestFirst(operations).find((operation) => operation.startedAt && operation.items.some((item) => item.projectId === projectId && item.action === 'generate' && !item.retryOfItemId));

/**
 * The thumbnails ticked for the download: the creator's own ticks, else the results of the last
 * creation, else the one the video uses, else the newest one.
 */
export function pickedOf(project: StudioProject, operations: StudioOperation[], kept?: KeptChoice['picked']): string[] {
  const work = lastWork(project.id, operations);
  const slots = slotsOf(project, operations);
  const all = slots.flatMap((slot) => ('version' in slot ? [slot.version.id] : []));
  // In the order on screen, whatever the order of the clicks: the files are numbered in this order.
  if (kept && Array.isArray(kept.ids) && (!work || work.id === kept.work)) return all.filter((id) => kept.ids.includes(id));
  const own = new Set(work?.items.map((item) => item.id));
  for (const item of newestFirst(operations).reverse().flatMap((operation) => operation.items)) if (item.retryOfItemId && own.has(item.retryOfItemId)) own.add(item.id);
  const fresh = slots.flatMap((slot) => ('version' in slot && own.has(slot.key) ? [slot.version.id] : []));
  if (fresh.length || (work && isMaking(project.id, operations))) return fresh;
  if (project.selectedVersionId && all.includes(project.selectedVersionId)) return [project.selectedVersionId];
  return created(project).slice(0, 1).map((version) => version.id);
}

/** Results of one piece of work that failed for the same reason. */
export interface Failure {
  key: string;
  operation: StudioOperation;
  items: StudioOperationItem[];
  /** The results to offer again: all of them, or one when it makes the whole group again. */
  retries: StudioOperationItem[];
}

/** What failed for a video and was not tried again since. */
export function failuresOf(projectId: string, operations: StudioOperation[], retryLinks: Record<string, { itemId: string }> = {}): Failure[] {
  const retried = studioRetries(operations, retryLinks);
  return newestFirst(operations).flatMap((operation) => {
    const failed = operation.items.filter((item) => item.projectId === projectId && item.state === 'failed');
    const again = failed.filter((item) => item.retryMode === 'new_preparation');
    const madeAgain = again.some((item) => retried.has(item.id));
    const groups = new Map<string, StudioOperationItem[]>();
    for (const item of failed) {
      if (retried.has(item.id) || (madeAgain && again.includes(item))) continue;
      const key = [operation.id, item.action, item.errorCode, item.retryMode].join(':');
      groups.set(key, [...(groups.get(key) || []), item]);
    }
    return Array.from(groups, ([key, items]) => {
      const retryable = items.filter((item) => item.retryable && item.errorCode !== 'GENERATION_DECLINED');
      return { key, operation, items, retries: items[0].retryMode === 'new_preparation' ? retryable.slice(0, 1) : retryable };
    });
  });
}

/** Its thumbnails are being made: it cannot be bought a second time by accident. */
export const isMaking = (projectId: string, operations: StudioOperation[]) =>
  operations.some((operation) => operation.state === 'running' && operation.items.some((item) => item.projectId === projectId && item.action === 'generate' && isActive(item)));

/** How far the thumbnails being made are; null when none is. */
export function progressOf(operations: StudioOperation[]) {
  const items = operations.filter((operation) => operation.state === 'running').flatMap((operation) => operation.items.filter((item) => item.action === 'generate'));
  if (!items.some(isActive)) return null;
  return { ready: items.filter((item) => item.state === 'succeeded').length, making: items.filter(isActive).length, total: items.length };
}

/** A check a person should look at; what an edit was asked to keep counts even without automatic checks. */
export const needsALook = ({ validation }: StudioVersion, checking: boolean) =>
  Boolean(validation?.checks.some((check) => check.status !== 'pass' && ((checking && validation.status === 'checked') || check.code.startsWith('preserve_'))));
