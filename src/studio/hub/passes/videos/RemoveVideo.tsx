import React, { useState } from 'react';
import { businessErrorBody } from '../../../../api/creatorBusiness';
import { useRemovePassVideo } from '../../../../hooks/useCreatorBusiness';
import { plainApiError } from '../../../../utils/plainApiError';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, ConfirmDialog, Notice, toast } from '../../../ui';
import { screenWords } from '../../business/businessFormat';
import { removeAcknowledgement, removeConfirmLines } from '../../business/passActions';

const words = hubPasses.remove;

export interface RemoveVideoProps {
  passId: string;
  video: { videoId: string; title: string };
  /** People who have the pass now: the creator agrees to this exact number. */
  holders: number;
  onClose: () => void;
  /** Holders are better served by a working video in its place. */
  onReplace?: () => void;
}

/** Asked before a video leaves a pass. When the number of holders moved in between, the new one is shown and agreed to again. */
export function RemoveVideo({ passId, video, holders, onClose, onReplace }: RemoveVideoProps) {
  const { mutateAsync } = useRemovePassVideo();
  const [corrected, setCorrected] = useState<{ holders: number; message: string }>();
  const people = corrected?.holders ?? holders;

  const remove = async () => {
    try {
      await mutateAsync({ passId, videoId: video.videoId, confirmBuyersWithAccess: people > 0 ? people : undefined });
      toast.success(words.done);
    } catch (error) {
      const body = businessErrorBody(error);
      if ((body?.code === 'REMOVAL_CONFIRMATION_STALE' || body?.code === 'REMOVAL_NOT_CONFIRMED') && body.buyersWithAccess !== undefined) {
        setCorrected({ holders: body.buyersWithAccess, message: screenWords(body.message) });
      }
      throw error;
    }
  };
  return (
    <ConfirmDialog
      // Another number was not agreed to: the question starts over, its box unticked.
      key={people}
      open
      onOpenChange={(open) => !open && onClose()}
      title={words.title(video.title)}
      action={words.action(people)}
      acknowledge={people > 0 ? removeAcknowledgement(people) : undefined}
      onConfirm={remove}
      failed={(error) => screenWords(plainApiError(error, words.failed).message)}
    >
      {corrected && <Notice tone="warning" role="alert">{corrected.message}</Notice>}
      <ul className="list-disc space-y-2 pl-4 text-ui-sm text-st-fg-2 marker:text-st-fg-3">
        {removeConfirmLines(people).map((line) => <li key={line}>{line}</li>)}
      </ul>
      {onReplace && <Button size="sm" onClick={onReplace}>{words.replaceInstead}</Button>}
    </ConfirmDialog>
  );
}
