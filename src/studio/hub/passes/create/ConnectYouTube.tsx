import React from 'react';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, EmptyState, YouTubeLogo } from '../../../ui';
import { ConnectionEffect } from './ConnectionEffect';
import { useConnectYouTube } from './useConnectYouTube';
import { useYouTubeConnection } from './useYouTubeConnection';

const words = hubCreatePass.connect;
const text = hubChannels.youtube;

/** Before the first pass: its videos come from a channel that is the creator's. */
export function ConnectYouTube() {
  const { channel } = useYouTubeConnection();
  const { connect, opening, failed } = useConnectYouTube();
  return (
    <EmptyState
      title={channel ? text.connectTitle(channel.name) : words.title}
      art={<YouTubeLogo className="h-8 w-auto" />}
      action={<Button variant="solid" loading={opening} onClick={connect}>{text.connect}</Button>}
    >
      <p>{words.why}</p>
      <div className="mt-3"><ConnectionEffect named /></div>
      {failed && <p role="alert" className="mt-3 text-ui-sm text-st-danger-fg">{text.didNotOpen}</p>}
    </EmptyState>
  );
}
