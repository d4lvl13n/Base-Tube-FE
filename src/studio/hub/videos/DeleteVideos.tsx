import React from 'react';
import { hubVideos } from '../../copy/hubVideos';
import { ConfirmDialog } from '../../ui';
import type { HubVideo } from './types';
import { titleOf } from './useVideoActions';

const words = hubVideos.remove;

export interface DeleteVideosProps {
  open: boolean;
  videos: readonly HubVideo[];
  onClose: () => void;
  /** Rejects with what to say. */
  onConfirm: () => Promise<void>;
}

/** Asked before videos are deleted from the list. */
export function DeleteVideos({ open, videos, onClose, onConfirm }: DeleteVideosProps) {
  const count = videos.length;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => { if (!next) onClose(); }}
      title={words.title(count)}
      description={count === 1 ? words.one(titleOf(videos[0])) : words.many}
      action={words.action(count)}
      onConfirm={onConfirm}
      failed={(failure) => (failure as Error).message}
    />
  );
}
