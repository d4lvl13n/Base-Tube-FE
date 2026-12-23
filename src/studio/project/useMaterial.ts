import { useEffect, useRef, useState } from 'react';
import { studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import type { StudioErrorInfo } from '../../api/studioErrors';
import type { useStudioProject } from '../../hooks/useStudioProject';
import type { StudioArtifact } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { toast } from '../ui';
import { uploadMaterial } from './uploadMaterial';
import type { PaidWork } from './usePaidWork';

export type Proposal = Extract<StudioArtifact, { kind: 'youtube_source' | 'brief_proposal' }>;
/** The details a proposal would write, as they can be changed before being used. */
export interface Details { videoTitle: string; summary: string; creatorHook: string; visualDirection: string }

type Project = ReturnType<typeof useStudioProject>;

/** Working from what exists: a video, a script or a thumbnail. Nothing here costs credits. */
export function useMaterial(project: Project, work: PaidWork) {
  const [busy, setBusy] = useState<'video' | 'script' | 'image' | null>(null);
  const [error, setError] = useState<(StudioErrorInfo & { from: 'video' | 'script' | 'image' }) | null>(null);
  const [proposal, setProposal] = useState<{ artifact: Proposal; operationId: string } | null>(null);
  /** The video read last: more details can be asked from it. */
  const [video, setVideo] = useState<{ operationId: string; title: string } | null>(null);
  /** Details asked by an upload, which has no button of its own. */
  const [asked, setAsked] = useState<{ key: string; scriptAssetIds: string[] } | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  // Reading takes seconds, and the details stay open meanwhile: what counts is what they say at the end.
  const latest = useRef(project);
  latest.current = project;

  const attempt = async (kind: NonNullable<typeof busy>, task: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try { await task(); }
    catch (failure) { if (mounted.current) setError({ ...studioError(failure), from: kind }); }
    finally { if (mounted.current) setBusy(null); }
  };

  const suggested = (artifact: Proposal): Details => {
    const { draft } = latest.current;
    return artifact.kind === 'youtube_source'
      ? { videoTitle: artifact.metadata.title.slice(0, 500), summary: artifact.metadata.description.slice(0, 3000), creatorHook: draft?.creatorHook || '', visualDirection: draft?.visualDirection || '' }
      : { videoTitle: artifact.briefInput.videoTitle, summary: artifact.briefInput.summary, creatorHook: artifact.briefInput.creatorHook, visualDirection: artifact.briefInput.visualDirection };
  };
  const use = async (operationId: string, details: Details) => {
    const { draft, setDraft, save } = latest.current;
    if (!draft) return;
    setDraft({ ...draft, ...details });
    await save({ sourceProposalOperationId: operationId });
  };

  const readVideo = (url: string) => attempt('video', async () => {
    const saved = await project.save();
    const { artifact, id } = await thumbnailStudioApi.youtubeSource(saved.id, saved.lockVersion, url);
    if (!mounted.current) return;
    setVideo({ operationId: id, title: artifact.metadata.title });
    const written = latest.current.draft;
    // Nothing written yet: there is nothing to replace, so nothing to ask.
    if (written?.videoTitle.trim() || written?.summary.trim()) { setProposal({ artifact, operationId: id }); return; }
    await use(id, suggested(artifact));
    toast.success(text.video.filled);
  });

  const askDetails = (key: string, scriptAssetIds: string[]) => {
    setAsked({ key, scriptAssetIds });
    return work.assist(key, 'prepare_brief', { scriptAssetIds });
  };
  const useScript = (file: File) => attempt('script', async () => {
    const asset = await uploadMaterial(file, 'script');
    await project.save({ sourceAssets: { scriptAssetId: asset.id } });
    await askDetails(`prepare_brief:script:${asset.id}`, [asset.id]);
  });
  const removeScript = () => attempt('script', async () => {
    const image = project.data?.currentRevision.sourceContext.assets?.find((asset) => asset.kind === 'image');
    // The server only removes every file at once: the image is put back.
    await project.save({ sourceAssets: null });
    if (image) await project.save({ sourceAssets: { imageAssetId: image.id } });
    if (mounted.current) setAsked(null);
  });
  const useImage = (file: File) => attempt('image', async () => {
    const asset = await uploadMaterial(file, 'source_image');
    const saved = await project.save({ sourceAssets: { imageAssetId: asset.id } });
    await thumbnailStudioApi.importVersion(saved.id, saved.lockVersion, asset.id);
    await project.reload({ keepTyped: true });
    // An untitled import gets its details suggested; written ones are left alone.
    if (!saved.currentRevision.briefInput.videoTitle.trim()) await askDetails(`prepare_brief:image:${asset.id}`, []);
  });

  return {
    busy,
    error,
    readVideo,
    useScript,
    removeScript,
    useImage,
    video,
    askFromVideo: () => (video ? work.assist(`prepare_brief:youtube:${video.operationId}`, 'prepare_brief', { sourceOperationId: video.operationId, scriptAssetIds: [] }) : Promise.resolve(undefined)),
    asked,
    /** The free details of a file added on Create. */
    askFromFile: ({ scriptAssetId, imageAssetId }: { scriptAssetId?: string; imageAssetId?: string }) =>
      askDetails(`prepare_brief:${scriptAssetId ? 'script' : 'image'}:${scriptAssetId || imageAssetId}`, scriptAssetId ? [scriptAssetId] : []),
    askAgain: () => (asked ? askDetails(asked.key, asked.scriptAssetIds) : Promise.resolve(undefined)),
    proposal,
    review: (artifact: Proposal, operationId: string) => setProposal({ artifact, operationId }),
    closeProposal: () => setProposal(null),
    suggested,
    use,
  };
}

export type Material = ReturnType<typeof useMaterial>;
