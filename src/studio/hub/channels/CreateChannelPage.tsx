import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { PageArea } from '../../shell/AppFrame';
import PageLoading from '../../shell/PageLoading';
import { LoadError, Page, PageHeader } from '../../ui';
import { ChannelReady } from './ChannelReady';
import { CreateChannelForm } from './CreateChannelForm';
import { YouTubeAnswerNotice } from './YouTubeAnswerNotice';
import { YouTubeStart } from './YouTubeStart';
import { forgetOrigin, readAnswer, readOrigin } from './youtubeTrip';

/** The server marks the channel that YouTube made or changed. */
const fromYouTube = (channels: Channel[]) =>
  channels.find((channel) => (channel as Channel & { youtube_verified?: boolean }).youtube_verified) ?? channels[0];

/**
 * /create-channel. It is also where YouTube sends the creator back (`?ytLinked=1` or
 * `?ytError=<code>`), whether the trip started here or in a channel's settings.
 */
export default function CreateChannelPage() {
  const { search, key } = useLocation();
  const [params] = useSearchParams();
  const { channels, isLoading, isError, retry } = useChannelSelection();
  const answer = readAnswer(params);
  const [origin] = useState(() => (answer ? readOrigin() : null));
  useEffect(() => { if (origin) forgetOrigin(); }, [origin]);
  // Made during this visit of the page: "Create channel" in the menu starts a new one.
  const [made, setMade] = useState<{ channel: Channel; visit: string }>();

  if (origin) return <Navigate to={origin + search} replace />;

  const linked = answer?.linked && channels.length > 0 ? fromYouTube(channels) : undefined;
  const ready = made?.visit === key ? made.channel : linked;
  return (
    <PageArea>
      <Page width="narrow">
        {ready ? <ChannelReady key={ready.id} channel={ready} /> : isLoading ? <PageLoading /> : (
          <>
            <PageHeader title={hubChannels.create} />
            {answer?.linked ? <LoadError onRetry={retry}>{hubChannels.start.unread}</LoadError> : (
              <div className="space-y-8">
                <YouTubeAnswerNotice />
                {!isError && channels.length === 0 && <YouTubeStart />}
                <CreateChannelForm key={made ? key : 'first'} onCreated={(channel) => setMade({ channel, visit: key })} />
              </div>
            )}
          </>
        )}
      </Page>
    </PageArea>
  );
}
