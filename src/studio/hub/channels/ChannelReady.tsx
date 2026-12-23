import React, { useEffect, useRef } from 'react';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { ButtonLink, EmptyState } from '../../ui';
import { ADD_VIDEOS, PASSES_OPEN } from '../nav';
import { publicPageOf } from './addresses';
import { useHubChannel } from './useHubChannel';

const text = hubChannels.start;

/** The channel exists, the hub is about it from now on, and its first videos are one click away. */
export function ChannelReady({ channel }: { channel: Channel }) {
  useHubChannel(channel);

  // The form that had the focus is gone.
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => place.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={place} tabIndex={-1} className="outline-none">
      <EmptyState
        heading="h1"
        title={<span className="break-words">{text.ready(channel.name)}</span>}
        action={
          <>
            <ButtonLink variant="primary" to={ADD_VIDEOS}>{text.addVideos}</ButtonLink>
            <ButtonLink to={publicPageOf(channel.handle)}>{hubChannels.view}</ButtonLink>
            {PASSES_OPEN && <ButtonLink to="/creator-hub/create-content-pass">{text.createPass}</ButtonLink>}
          </>
        }
      />
    </div>
  );
}
