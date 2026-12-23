import React from 'react';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { useYouTubeConnection } from './useYouTubeConnection';

const words = hubCreatePass.connect;
const text = hubChannels.youtube;

/** What connecting YouTube writes over, and on which channel. Shown wherever a button leaves for Google. */
export function ConnectionEffect({ named = false }: { /** The title above says which channel it is. */ named?: boolean }) {
  const { channel } = useYouTubeConnection();
  if (!channel) return <p>{channel === null ? words.creates : words.replaces}</p>;
  const which = channel.chosen ? !named && text.connectTitle(channel.name) : text.onlyFor(channel.name);
  return (
    <div>
      {which && <p className="font-medium text-st-fg">{which}</p>}
      <p>{text.connectBody}</p>
    </div>
  );
}
