import React from 'react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { common } from '../../copy/common';
import { hubAssist } from '../../copy/hubAssist';
import { hubUploads, thumbnailProblems, unknownThumbnailProblem } from '../../copy/hubUploads';
import { Button, InfoTip, Notice, Working } from '../../ui';
import { displayTitle, isThumbnailSaving } from './draftStatus';
import { useDraftPreview } from './useDraftPreview';
import { IMAGE_FILES, useFilePicker } from './useFilePicker';
import { useVideoFrame } from './videoFrame';
import { VideoStage } from './VideoStage';

const text = hubUploads.draft;
/** The image itself is refused or gone: only a new choice can help. */
const NEEDS_ANOTHER = ['THUMBNAIL_FILE_MISSING', 'INVALID_THUMBNAIL', 'INVALID_DRAFT_ASSET', 'THUMBNAIL_TOO_LARGE'];

interface ThumbnailFieldProps {
  draft: WorkspaceDraft;
  workspace: DraftWorkspaceApi;
  /** Why the last image was not taken, or is not kept by this browser. */
  message: string | null;
  onMessage: (message: string | null) => void;
  onCreate: () => void;
}

/** The thumbnail: an image from the video, one from the creator, or one AI creates. */
export function ThumbnailField({ draft, workspace, message, onMessage, onCreate }: ThumbnailFieldProps) {
  const { key, record, entry } = draft;
  const choice = record.thumbnail;
  const { thumbnailUrl, playbackUrl } = useDraftPreview(draft, workspace);
  const frame = useVideoFrame(thumbnailUrl ? null : entry?.file);
  const picker = useFilePicker(text.thumbnailChoose, ([image]) => {
    onMessage(null);
    void workspace.chooseThumbnailFile(key, image, image.name, 'import').then((result) => onMessage(result.message));
  }, { accept: IMAGE_FILES });

  const own = choice ? choice.kind === 'custom' : record.server?.thumbnail.source === 'custom';
  const saving = isThumbnailSaving(draft);
  const failed = choice?.status === 'failed';
  const problem = choice?.errorCode ?? '';
  const lostOnReload = !!choice && !choice.blobPersisted && !failed && choice.status !== 'selected';
  const warning = message ?? (lostOnReload ? text.thumbnailNotKept : null);
  const automatic = () => { onMessage(null); workspace.chooseAutomaticThumbnail(key); };

  return (
    <section aria-label={text.thumbnail}>
      <div className="mb-1.5 flex min-h-5 items-center gap-1.5">
        <h3 className="text-ui-sm font-medium text-st-fg">{text.thumbnail}</h3>
        <InfoTip label={text.thumbnail}>{text.thumbnailInfo}</InfoTip>
      </div>
      <VideoStage title={displayTitle(draft)} imageUrl={thumbnailUrl ?? frame} file={entry?.file ?? null} playbackUrl={playbackUrl} />
      {picker.input}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={picker.choose}>{text.thumbnailChoose}</Button>
        <Button size="sm" onClick={onCreate}>{hubAssist.thumbnail.open}</Button>
        {own && <Button size="sm" variant="ghost" onClick={automatic} className="-ml-2.5">{text.thumbnailAutomatic}</Button>}
      </div>
      <div aria-live="polite" className="mt-2 space-y-2 text-ui-xs text-st-fg-2 empty:hidden">
        {saving && <Working>{text.thumbnailSaving}</Working>}
        {failed && (
          <Notice
            tone="danger"
            title={text.thumbnailFailed}
            action={!NEEDS_ANOTHER.includes(problem) && <Button size="sm" onClick={() => workspace.retryThumbnail(key)}>{common.retry}</Button>}
          >
            {thumbnailProblems[problem] ?? unknownThumbnailProblem}
          </Notice>
        )}
        {warning && <p role="alert" className="text-st-warning-fg">{warning}</p>}
      </div>
    </section>
  );
}
