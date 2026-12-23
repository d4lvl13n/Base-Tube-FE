import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import type { StudioProject, StudioVersion } from '../../types/thumbnailStudio';
import { mergeVersions } from './versions';

export interface VersionImage {
  src?: string;
  /** The preview could not be read. The file itself can still be downloaded. */
  failed: boolean;
}

/** The versions of a project with their pictures, the older pages, and the ones that just arrived. */
export function useVersions(data: StudioProject, onArrived: (arrived: StudioVersion[]) => void) {
  const [older, setOlder] = useState<StudioVersion[]>([]);
  const [cursor, setCursor] = useState(data.versionsNextCursor);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderFailed, setOlderFailed] = useState(false);
  useEffect(() => setCursor(data.versionsNextCursor), [data.versionsNextCursor]);
  const versions = useMemo(() => mergeVersions(data, older), [data, older]);

  const pictured = useMemo(() => Array.from(new Map(versions.map((version) => [version.assetId, version])).values()), [versions]);
  const { queries } = useStudioAssets(pictured.map((version) => version.assetId), (id) => pictured.find((version) => version.assetId === id)?.asset || undefined);
  const image = (version: StudioVersion): VersionImage => {
    const read = queries[pictured.findIndex((item) => item.assetId === version.assetId)];
    return { src: read?.data?.url, failed: Boolean(read?.error && !read.data) };
  };

  // Compared with the last read: only what the server delivers while the page is open is new.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  const arrivedNow = useRef(onArrived);
  arrivedNow.current = onArrived;
  useEffect(() => {
    const before = seen.current;
    seen.current = new Set([...Array.from(before ?? []), ...data.versions.map((version) => version.id)]);
    const arrived = before ? data.versions.filter((version) => !before.has(version.id)) : [];
    if (!arrived.length) return;
    setFresh((current) => new Set([...Array.from(current), ...arrived.map((version) => version.id)]));
    arrivedNow.current(arrived);
  }, [data.versions]);

  /** Reads one more page of the past. Returns what it held. */
  const loadOlder = useCallback(async () => {
    if (!cursor) return [];
    setLoadingOlder(true);
    setOlderFailed(false);
    try {
      const page = await thumbnailStudioApi.versions(data.id, cursor);
      setOlder((current) => [...current, ...page.items]);
      setCursor(page.nextCursor);
      return page.items;
    } catch {
      setOlderFailed(true);
      return [];
    } finally {
      setLoadingOlder(false);
    }
  }, [cursor, data.id]);

  return { versions, image, fresh, loadOlder, hasOlder: Boolean(cursor), loadingOlder, olderFailed };
}

export type Versions = ReturnType<typeof useVersions>;
