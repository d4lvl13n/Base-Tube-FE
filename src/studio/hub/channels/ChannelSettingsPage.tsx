import React from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { hubChannels } from '../../copy/hubChannels';
import { PageArea } from '../../shell/AppFrame';
import { ButtonLink, EmptyState, LoadError, Page } from '../../ui';
import { CHANNELS, settingsOf } from './addresses';
import { ChannelSettings, ChannelSettingsLoading } from './ChannelSettings';
import { useHubChannel } from './useHubChannel';
import { useOwnChannel } from './useOwnChannel';

const text = hubChannels.missing;

/** /creator-hub/channels/:channelId, where the channel is named by its id or its handle. */
export default function ChannelSettingsPage() {
  const { channelId = '' } = useParams();
  const { search } = useLocation();
  const { channel, state, retry } = useOwnChannel(channelId);
  const navigate = useNavigate();
  useHubChannel(channel, (chosen) => navigate(settingsOf(chosen)));

  if (channel) {
    // A handle can change while its settings are open: the id stays.
    if (String(channel.id) !== channelId) return <Navigate to={settingsOf(channel.id) + search} replace />;
    return <ChannelSettings key={channel.id} channel={channel} />;
  }
  if (state === 'loading') return <ChannelSettingsLoading />;
  return (
    <PageArea>
      <Page width="narrow">
        {state === 'failed'
          ? <LoadError onRetry={retry}>{text.failed}</LoadError>
          : <EmptyState heading="h1" title={text.title} action={<ButtonLink to={CHANNELS}>{hubChannels.all}</ButtonLink>} />}
      </Page>
    </PageArea>
  );
}
