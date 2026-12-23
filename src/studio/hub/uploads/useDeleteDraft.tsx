import React, { useRef, useState } from 'react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { ConfirmDialog, toast } from '../../ui';
import { displayTitle, isPublished } from './draftStatus';
import { useLatest } from './useLatest';

const text = hubUploads.remove;

/** Asks before a draft or a video is deleted. One for the page: the list and the open draft share it. */
export function useDeleteDraft(workspace: DraftWorkspaceApi) {
  const [open, setOpen] = useState(false);
  // Kept while the dialog leaves the screen: the draft itself is gone by then.
  const asked = useRef<WorkspaceDraft>();
  const latest = useLatest(workspace);
  const draft = asked.current;
  const published = !!draft && isPublished(draft);

  const remove = async () => {
    const { key } = draft!;
    if (await workspace.deleteDraft(key)) { toast.success(published ? text.videoDone : text.done); return; }
    throw new Error(await latest.after((now) => now.items.find((item) => item.key === key)?.runtime.deleteError ?? text.failed));
  };

  return {
    ask: (next: WorkspaceDraft) => { asked.current = next; setOpen(true); },
    dialog: draft && (
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={text.title(displayTitle(draft))}
        description={published ? text.videoDetail : text.draftDetail}
        action={published ? text.video : text.draft}
        onConfirm={remove}
        failed={(error) => (error as Error).message}
      />
    ),
  };
}
