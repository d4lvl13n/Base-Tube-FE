import React, { useState } from 'react';
import type { DraftWorkspaceApi } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { Button, ConfirmDialog, Notice } from '../../ui';

const text = hubUploads.waiting;

/** After a reload the browser lost the files: give them all back at once, or delete their drafts. */
export function WaitingFiles({ workspace, onChoose }: { workspace: DraftWorkspaceApi; onChoose: () => void }) {
  const [asking, setAsking] = useState(false);
  const waiting = workspace.waitingForFile;
  const count = waiting.length;

  const removeAll = async () => {
    let failed = 0;
    for (const { key } of waiting) {
      // One by one: the server refuses many deletions at the same moment.
      // eslint-disable-next-line no-await-in-loop
      if (!(await workspace.deleteDraft(key))) failed += 1;
    }
    if (failed) throw new Error(text.removeFailed(failed));
  };

  return (
    <>
      <Notice
        tone="warning"
        title={text.title(count)}
        action={
          <>
            <Button size="sm" variant="ghost" onClick={() => setAsking(true)}>{text.remove(count)}</Button>
            <Button size="sm" onClick={onChoose}>{text.choose(count)}</Button>
          </>
        }
      >
        <p>{hubUploads.file.reselect}</p>
      </Notice>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={text.removeTitle(count)}
        description={text.removeDetail}
        action={text.remove(count)}
        onConfirm={removeAll}
        failed={(error) => (error as Error).message}
      />
    </>
  );
}
