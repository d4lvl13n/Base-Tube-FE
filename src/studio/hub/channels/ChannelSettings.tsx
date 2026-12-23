import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { PageArea } from '../../shell/AppFrame';
import { ButtonLink, Page, PageHeader, Skeleton } from '../../ui';
import { CHANNELS, publicPageOf } from './addresses';
import { DeleteChannel } from './DeleteChannel';
import { SettingsForm } from './SettingsForm';
import { YouTubeAnswerNotice } from './YouTubeAnswerNotice';
import { YouTubeSection } from './YouTubeSection';

/** One channel: what visitors see of it, its YouTube connection, and its end. */
export function ChannelSettings({ channel }: { channel: Channel }) {
  const { channels } = useChannelSelection();
  return (
    <PageArea>
      <Page width="narrow">
        {channels.length > 1 && (
          <ButtonLink to={CHANNELS} size="sm" variant="ghost" className="-ml-2.5 mb-2"><ArrowLeft aria-hidden="true" />{hubChannels.all}</ButtonLink>
        )}
        <PageHeader title={<span className="break-words">{channel.name}</span>} actions={<ButtonLink to={publicPageOf(channel.handle)}>{hubChannels.view}</ButtonLink>} />
        <YouTubeAnswerNotice className="mb-6" />
        <SettingsForm channel={channel}>
          <div className="mt-6 space-y-10">
            <YouTubeSection channel={channel} />
            <DeleteChannel channel={channel} />
          </div>
        </SettingsForm>
      </Page>
    </PageArea>
  );
}

/** The shape of the page, while the channels load. */
export function ChannelSettingsLoading() {
  return (
    <PageArea>
      <Page width="narrow">
        <div aria-busy="true" className="space-y-5">
          <Skeleton className="mb-6 h-9 w-1/2" />
          <Skeleton className="aspect-[4/1] w-full rounded-xl" />
          {[0, 1, 2].map((field) => <Skeleton key={field} className="h-9 w-full coarse:h-11" />)}
        </div>
      </Page>
    </PageArea>
  );
}
