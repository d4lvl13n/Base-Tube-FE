import React, { useState } from 'react';
import { Check, Copy, ListX, Lock, MoreHorizontal, Trash2 } from 'lucide-react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { Button, ButtonLink, ConfirmDialog, IconButton, Menu, MenuItem, MenuSeparator, useCopy } from '../../ui';
import { isPublished } from './draftStatus';
import { useLatest } from './useLatest';

const text = hubUploads.publish;

/** What can be done with a video once it is published. */
export function PublishedActions({ draft, videoId, workspace, onDelete }: { draft: WorkspaceDraft; videoId: number | null; workspace: DraftWorkspaceApi; onDelete: () => void }) {
  const { key } = draft;
  const address = `/video/${videoId}`;
  const link = `${window.location.origin}${address}`;
  const { state, copy } = useCopy(link);
  const [asking, setAsking] = useState(false);
  const latest = useLatest(draft);

  const makePrivate = async () => {
    await workspace.unpublish(key);
    // The answer comes as a state of the draft. When it was lost, the bar says so and offers to check again.
    const failure = await latest.after((now) => (isPublished(now) && !now.record.publication ? now.runtime.publishError ?? text.privateFailed : null));
    if (failure) throw new Error(failure);
  };

  return (
    <>
      {videoId !== null && (
        <>
          <Button onClick={() => void copy()}>{state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{state === 'copied' ? text.linkCopied : text.copyLink}</Button>
          <ButtonLink to={address}>{text.view}</ButtonLink>
        </>
      )}
      <Menu label={text.more} side="top" trigger={<IconButton label={text.more}><MoreHorizontal aria-hidden="true" /></IconButton>}>
        <MenuItem icon={<Lock aria-hidden="true" />} onSelect={() => setAsking(true)}>{text.makePrivate}</MenuItem>
        <MenuItem icon={<ListX aria-hidden="true" />} onSelect={() => workspace.dismiss(key)}>{text.removeFromList}</MenuItem>
        <MenuSeparator />
        <MenuItem icon={<Trash2 aria-hidden="true" />} tone="danger" onSelect={onDelete}>{hubUploads.remove.video}</MenuItem>
      </Menu>
      {state === 'failed' && <p role="alert" className="basis-full select-text break-all text-right text-ui-xs text-st-fg-2">{text.linkFailed}{' '}<span className="text-st-fg">{link}</span></p>}
      <ConfirmDialog open={asking} onOpenChange={setAsking} title={text.privateTitle} description={text.privateDetail} action={text.makePrivate} tone="solid" onConfirm={makePrivate} failed={(error) => (error as Error).message} />
    </>
  );
}
