import { studioRetries } from '../../hooks/useStudioOperation';
import type { StudioOperation, StudioOperationItem, StudioProject, StudioVersion } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { shortDay } from '../time';
import type { ThumbShape } from '../ui';

/** Every version read so far, once each: the first page, the kept one, then the older pages. */
export function mergeVersions(data: StudioProject, older: StudioVersion[]): StudioVersion[] {
  const all = [...data.versions, ...(data.selectedVersion ? [data.selectedVersion] : []), ...older];
  return Array.from(new Map(all.map((version) => [version.id, version])).values());
}

export function shapeOf(version: StudioVersion): ThumbShape {
  if (version.outputFormat) return version.outputFormat;
  const { width, height } = version.asset ?? {};
  return width && height && height > width ? 'portrait' : 'landscape';
}

/** "Edit, 10:32". It never changes when newer versions arrive. */
export function versionLabel(version: { kind?: string; createdAt?: string }, now = new Date()): string {
  const name = text.versionNames[version.kind || ''] || text.versionNames.generation;
  const date = version.createdAt ? new Date(version.createdAt) : null;
  if (!date || !Number.isFinite(date.getTime())) return name;
  const today = date.toDateString() === now.toDateString();
  return text.versionName(name, today ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : shortDay(date));
}

/** The words this image shows: '' for none, null when nobody knows (an imported image, a composition). */
export const headlineOf = ({ headline }: Pick<StudioVersion, 'headline'>): string | null => headline ?? null;

export const MAX_COMPARED = 3;

export interface Comparison {
  versions: StudioVersion[];
  /** The two are the same image before and after an edit. */
  pair: boolean;
}

/**
 * What stands side by side. Chosen by hand first. Else an edit with the image it came from, a
 * kept image with its latest edit, or the thumbnails created together.
 */
export function comparison({ versions, current, opened, chosen }: {
  versions: StudioVersion[];
  current?: StudioVersion;
  /** The person opened this version, rather than landing on it. */
  opened: boolean;
  chosen: string[];
}): Comparison {
  if (!current) return { versions: [], pair: false };
  const same = (version: StudioVersion) => shapeOf(version) === shapeOf(current);
  const byHand = chosen.flatMap((id) => versions.filter((version) => version.id === id && same(version))).slice(0, MAX_COMPARED);
  const isPair = (items: StudioVersion[]) => items.length === 2 && items[1].parentVersionId === items[0].id;
  if (byHand.length > 1) {
    const ordered = isPair([byHand[1], byHand[0]]) ? [byHand[1], byHand[0]] : byHand;
    return { versions: ordered, pair: isPair(ordered) };
  }
  const parent = versions.find((version) => version.id === current.parentVersionId);
  if (parent && same(parent)) return { versions: [parent, current], pair: true };
  const newest = versions[0];
  if (!opened && newest.parentVersionId === current.id && same(newest)) return { versions: [current, newest], pair: true };
  const siblings = current.parentVersionId ? [] : versions.filter((version) =>
    version.id !== current.id && same(version) && version.revisionId === current.revisionId && version.kind === current.kind);
  return { versions: [current, ...siblings].slice(0, MAX_COMPARED), pair: false };
}

export interface BoardTile {
  key: string;
  operation?: StudioOperation;
  item?: StudioOperationItem;
  version?: StudioVersion;
}

const isCreation = (operation: StudioOperation) => operation.items.length > 0 && operation.items.every((item) => item.action === 'generate');

/** Thumbnails of one creation are finished within this time of each other. */
const TOGETHER = 15 * 60_000;

/**
 * All the thumbnails, as tiles, the latest work first. Those created together stay in the order
 * they were asked, so a finished one appears where it was awaited and nothing moves. A new try
 * takes the place of the one that failed.
 */
export function boardTiles(operations: StudioOperation[], versions: StudioVersion[], retryLinks: Record<string, { itemId: string }> = {}): BoardTile[] {
  const placed = new Set<string>();
  const groups: Array<{ at: number; tiles: BoardTile[] }> = [];
  const creations = operations.filter(isCreation).sort((a, b) => Date.parse(b.startedAt || '') - Date.parse(a.startedAt || ''));
  const retries = studioRetries(creations, retryLinks);
  const place = (operation: StudioOperation, tiles: BoardTile[]) => {
    // A failed preparation is made again as a whole: its new group replaces all of it.
    const again = operation.items.filter((item) => item.state === 'failed' && item.retryMode === 'new_preparation');
    const group = again.find((item) => retries.has(item.id));
    operation.items.forEach((item) => {
      const retry = item.state === 'failed' ? retries.get(item.id) : undefined;
      if (retry) { place(retry, tiles); return; }
      if (group && again.includes(item)) return;
      const artifact = item.artifact?.kind === 'version' ? item.artifact.versionId : null;
      const version = versions.find((candidate) => candidate.operationItemId === item.id || candidate.id === artifact);
      if (version) {
        if (placed.has(version.id)) return;
        placed.add(version.id);
      }
      tiles.push({ key: item.id, operation, item, version });
    });
  };
  const shown = new Set(creations.flatMap((operation) => operation.items.map((item) => item.id)));
  const isRetry = new Set(Array.from(retries).filter(([id]) => shown.has(id)).map(([, operation]) => operation.id));
  creations.filter((operation) => !isRetry.has(operation.id)).forEach((operation) => {
    const tiles: BoardTile[] = [];
    place(operation, tiles);
    groups.push({ at: Date.parse(operation.startedAt || '') || Infinity, tiles });
  });
  // The work behind older ones is forgotten: what was created at the same time, from the same details, was asked together.
  let last: { version: StudioVersion; at: number; tiles: BoardTile[] } | null = null;
  versions.forEach((version) => {
    if (placed.has(version.id)) return;
    const at = Date.parse(version.createdAt) || 0;
    const created = version.kind === 'generation' && !version.parentVersionId;
    if (created && last && last.version.revisionId === version.revisionId && Math.abs(last.at - at) < TOGETHER) {
      last.tiles.unshift({ key: version.id, version });
      return;
    }
    const tiles = [{ key: version.id, version }];
    groups.push({ at, tiles });
    if (created) last = { version, at, tiles };
  });
  return groups.map((group, index) => ({ ...group, index })).sort((a, b) => (a.at === b.at ? a.index - b.index : b.at - a.at)).flatMap((group) => group.tiles);
}
