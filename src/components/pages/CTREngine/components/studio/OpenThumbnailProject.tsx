import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import type { StudioErrorInfo } from '../../../../../api/studioErrors';
import { studioError, thumbnailStudioApi } from '../../../../../api/thumbnailStudio';
import { useStudioAccount } from '../../../../../hooks/useStudioAccount';
import { invalidateStudioProjectLists } from '../../../../../hooks/useStudioProject';
import { brief as briefText } from '../../../../../studio/copy/brief';
import { library } from '../../../../../studio/copy/library';
import { EDIT_INSTRUCTION } from '../../../../../studio/library/images';
import { Button, ButtonLink, Notice, type ThumbShape } from '../../../../../studio/ui';
import { emptyStudioBrief } from '../../../../../types/thumbnailStudio';
import { StudioErrorText } from './StudioErrorDetail';

export interface OpenThumbnailProjectProps {
  thumbnailId: string | number;
  prompt: string;
  /** Names the project. */
  title?: string;
  shape?: ThumbShape;
  /** It was made in a project. */
  studio?: boolean;
  /** Known for a composition: its id is the one of a version of this project. */
  projectId?: string;
}

/** How many pages of projects are read to find the one an image was made in. */
const PAGES = 3;

/** The project this image is a version of. The library gives its name only, so its versions tell. */
async function projectOf(assetId: string, name: string): Promise<{ id: string; versionId: string } | null> {
  let cursor: string | undefined;
  for (let page = 0; page < PAGES; page += 1) {
    const { items, nextCursor } = await thumbnailStudioApi.projects({ cursor });
    const isIt = (version?: { id: string; assetId: string } | null) => version?.assetId === assetId;
    for (const item of items) {
      const cover = [item.selectedVersion, item.latestVersion].find(isIt);
      if (cover) return { id: item.id, versionId: cover.id };
    }
    const named = await Promise.all(items.filter((item) => item.name === name).slice(0, 3).map((item) => thumbnailStudioApi.project(item.id)));
    for (const project of named) {
      const version = project.versions.find(isIt);
      if (version) return { id: project.id, versionId: version.id };
    }
    if (!nextCursor) return null;
    cursor = nextCursor;
  }
  return null;
}

/** An image is edited in a project: its own when it came from one, else a new one made from it, free. */
export function OpenThumbnailProject({ thumbnailId, prompt, title, shape = 'landscape', studio = false, projectId }: OpenThumbnailProjectProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const account = useStudioAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  if (projectId) return <ButtonLink block to={`/ai-thumbnails/projects/${projectId}?tab=edit&version=${thumbnailId}`}>{library.image.edit}</ButtonLink>;
  if (!/^\d+$/.test(String(thumbnailId))) return null;
  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const asset = await thumbnailStudioApi.assetFromThumbnail(Number(thumbnailId));
      const made = studio && title ? await projectOf(asset.id, title).catch(() => null) : null;
      if (made) { navigate(`/ai-thumbnails/projects/${made.id}?tab=edit&version=${made.versionId}`); return; }
      const brief = emptyStudioBrief();
      // An edit needs a title.
      brief.videoTitle = title?.trim().slice(0, 500) || briefText.untitled;
      brief.visualDirection = EDIT_INSTRUCTION.test(prompt) ? '' : prompt.slice(0, 3000);
      brief.outputFormat = shape;
      const project = await thumbnailStudioApi.createProject({
        name: title?.trim().slice(0, 120) || library.image.imported,
        briefInput: brief,
        importedAssetId: asset.id,
        sourceContext: { imageAssetId: asset.id },
      });
      invalidateStudioProjectLists(client, account);
      navigate(`/ai-thumbnails/projects/${project.id}?tab=edit`);
    } catch (failure) {
      setError(studioError(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button block loading={busy} onClick={() => void open()}>{library.image.edit}</Button>
      {error && <Notice tone="danger" className="col-span-full"><StudioErrorText error={error} /></Notice>}
    </>
  );
}
