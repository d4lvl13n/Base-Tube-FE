import { studioRetries } from '../../hooks/useStudioOperation';
import type { StudioOperation, StudioOperationItem, StudioProject, StudioProjectSummary, StudioVersion } from '../../types/thumbnailStudio';

/** The server takes three videos at a time. */
export const BATCH_LIMIT = 3;
/** Thumbnails shown for a video before the others are asked for. */
export const SHOWN = 4;

/** The videos named in the address: real ids, each once, three at most. */
export const readChosen = (value: string | null) =>
  Array.from(new Set((value || '').split(',').filter((id) => /^[0-9a-f-]{36}$/i.test(id)))).slice(0, BATCH_LIMIT);

export type Gap = 'title' | 'link' | 'channel';

/** What stops this video from being made with the others. The first one with a channel sets it. */
export function gapOf(project: StudioProject, projects: StudioProject[]): Gap | null {
  if (!project.currentRevision.brief.videoTitle.trim()) return 'title';
  return projects.length < 2 ? null : pairGap(project, projects);
}

/** Whether a video can be made with the ones already chosen. */
export function pairGap(project: Pick<StudioProjectSummary, 'youtubeChannelId'>, others: Array<Pick<StudioProjectSummary, 'youtubeChannelId'>>): 'link' | 'channel' | null {
  if (!project.youtubeChannelId) return 'link';
  const channel = others.find((other) => other.youtubeChannelId)?.youtubeChannelId;
  return !channel || channel === project.youtubeChannelId ? null : 'channel';
}

type Tickable = Pick<StudioProjectSummary, 'youtubeChannelId' | 'selectedVersionId'>;
/**
 * What keeps a video out of the ones already ticked. Together they are made, or their chosen
 * thumbnails are downloaded in one file: the second needs no link. `alone`: a ticked one is in the way.
 */
export function joinGap(project: Tickable, ticked: Tickable[]): 'link' | 'channel' | 'alone' | null {
  if (!ticked.length || [project, ...ticked].every((item) => item.selectedVersionId)) return null;
  return pairGap(project, ticked) ?? (ticked.some((item) => !item.youtubeChannelId) ? 'alone' : null);
}

const IMAGE_ACTIONS = ['generate', 'edit', 'overlay'];
export const isActive = (item: StudioOperationItem) => !['succeeded', 'failed'].includes(item.state);
const newestFirst = (operations: StudioOperation[]) => operations.slice().sort((a, b) => Date.parse(b.startedAt || '') - Date.parse(a.startedAt || ''));

/** A thumbnail, or the place of one being made. The place keeps its key when the image arrives. */
export type Slot = { key: string; version: StudioVersion } | { key: string; making: StudioOperationItem };

/** How long a finished image may take to show up in its project. */
const ARRIVAL = 30_000;

/** The thumbnails of a video, those of the current work first and in the order they were asked. */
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
  return [...slots, ...versions.filter((version) => !placed.has(version.id)).map((version) => ({ key: version.id, version }))];
}

/** The first thumbnails of a video, always with the one that was chosen. */
export function firstSlots(slots: Slot[], chosenId: string | null): Slot[] {
  const first = slots.slice(0, SHOWN);
  const isChosen = (slot: Slot) => 'version' in slot && slot.version.id === chosenId;
  const chosen = slots.find(isChosen);
  return !chosen || first.some(isChosen) ? first : [...first.slice(0, -1), chosen];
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
