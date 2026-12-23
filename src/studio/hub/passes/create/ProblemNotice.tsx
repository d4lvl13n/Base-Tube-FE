import React from 'react';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, ButtonLink, Notice } from '../../../ui';
import { ConnectionEffect } from './ConnectionEffect';
import type { PassProblem } from './passError';
import { useConnectYouTube } from './useConnectYouTube';

export interface ProblemNoticeProps {
  title: string;
  problem: PassProblem;
  /** What fixes it in this step, when the way out is not on another page. */
  children?: React.ReactNode;
}

/** Why the pass was not saved or published, and what fixes it. */
export function ProblemNotice({ title, problem, children }: ProblemNoticeProps) {
  const youtube = useConnectYouTube();
  const connects = problem.action === 'link-youtube';
  return (
    <Notice
      tone="danger"
      title={title}
      action={
        connects ? <Button size="sm" loading={youtube.opening} onClick={youtube.connect}>{hubChannels.youtube.connect}</Button>
          : problem.action === 'verify-channel' ? <ButtonLink size="sm" to="/creator-hub/channels">{hubCreatePass.details.toChannels}</ButtonLink>
          : children
      }
    >
      <p>{youtube.failed ? hubChannels.youtube.didNotOpen : problem.message}</p>
      {connects && <ConnectionEffect />}
    </Notice>
  );
}
