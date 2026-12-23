import React from 'react';
import { channel as copy } from '../copy/channel';
import { Notice } from '../ui';
import type { YouTubeReturn } from './address';
import { DismissButton } from './DismissButton';

/** What YouTube answered, once, when the creator comes back from Google. The form under it holds the channel to audit again. */
export function YouTubeNotice({ answer, onDismiss }: { answer: YouTubeReturn; onDismiss: () => void }) {
  const linked = answer.kind === 'linked';
  return (
    <Notice
      tone={linked ? 'success' : 'warning'}
      role="status"
      title={linked ? copy.youtube.linkedTitle : copy.youtube.failedTitle}
      action={<DismissButton onClick={onDismiss} />}
    >
      <p>{linked ? copy.youtube.linked : copy.youtube.failed[answer.code] ?? copy.youtube.failedOther}</p>
    </Notice>
  );
}
