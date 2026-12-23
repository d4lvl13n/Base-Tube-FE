import { useEffect } from 'react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';

const time = (value?: string | null) => (value ? new Date(value).getTime() : Infinity);

/** The private image and video of a draft on the server. Their addresses last five minutes. */
export function useDraftPreview({ key, record }: WorkspaceDraft, workspace: DraftWorkspaceApi) {
  const { server } = record;
  const { loadPreview } = workspace;
  const preview = workspace.preview(key);
  const wanted = !!record.draftId && (!!server?.playbackReady || !!server?.thumbnail.ready);
  const version = `${server?.playbackReady} ${server?.thumbnail.assetId} ${server?.thumbnail.ready}`;
  useEffect(() => { if (wanted) void loadPreview(key); }, [key, loadPreview, version, wanted]);

  // Asked for again 30 seconds before the first one ends: the player never holds a dead address.
  const ends = Math.min(time(preview?.playback?.expiresAt), time(preview?.thumbnail?.expiresAt));
  useEffect(() => {
    if (!wanted || !Number.isFinite(ends)) return undefined;
    const timer = window.setTimeout(() => void loadPreview(key), Math.max(5_000, ends - Date.now() - 30_000));
    return () => window.clearTimeout(timer);
  }, [ends, key, loadPreview, wanted]);

  // What was chosen here wins. On the way back to the automatic image, the server still holds the old one.
  const leaving = record.thumbnail?.kind === 'automatic' && record.thumbnail.status !== 'selected';
  return {
    thumbnailUrl: workspace.thumbnailPreviewUrl(key) ?? (leaving ? null : preview?.thumbnail?.url ?? null),
    playbackUrl: server?.playbackReady ? preview?.playback?.url ?? null : null,
  };
}
