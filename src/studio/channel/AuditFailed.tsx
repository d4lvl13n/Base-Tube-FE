import React from 'react';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { channel as copy } from '../copy/channel';
import { Button, Notice } from '../ui';
import { DismissButton } from './DismissButton';
import { canRetry, type ChannelAuditFailure } from './useChannelAudit';

/** What went wrong, and "Try again" only when the same request can work. */
export function AuditFailed({ failure, onRetry, onDismiss }: { failure: ChannelAuditFailure; onRetry: () => void; onDismiss: () => void }) {
  return (
    <Notice
      tone="danger"
      action={(
        <>
          {canRetry(failure) && <Button size="sm" onClick={onRetry}>{copy.errors.retry}</Button>}
          <DismissButton onClick={onDismiss} />
        </>
      )}
    >
      <p className="text-st-fg">{failure.message}<TechnicalErrorDetail detail={failure.technical} /></p>
    </Notice>
  );
}
