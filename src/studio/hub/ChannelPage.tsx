import React from 'react';
import { useChannelSelection } from '../../contexts/ChannelSelectionContext';
import type { Channel } from '../../types/channel';
import { hub } from '../copy/hub';
import { PageArea } from '../shell/AppFrame';
import PageLoading from '../shell/PageLoading';
import { ButtonLink, EmptyState, LoadError, Page, PageHeader, type PageHeaderProps } from '../ui';
import { CREATE_CHANNEL } from './nav';

export interface ChannelPageProps extends Omit<PageHeaderProps, 'className'> {
  width?: React.ComponentProps<typeof Page>['width'];
  /** The page, once the chosen channel is known. It starts over when the channel changes. */
  children: (channel: Channel) => React.ReactNode;
}

/** A page about the chosen channel. Until there is one: loading, a failure to retry, or the way to create it. */
export function ChannelPage({ width, children, actions, tabs, title }: ChannelPageProps) {
  const { selectedChannel, channels, isLoading, isError, retry } = useChannelSelection();
  return (
    <PageArea>
      <Page width={width}>
        <PageHeader title={title} actions={selectedChannel && actions} tabs={selectedChannel && tabs} />
        {selectedChannel ? <React.Fragment key={selectedChannel.id}>{children(selectedChannel)}</React.Fragment>
          : isLoading || channels.length > 0 ? <PageLoading />
          : isError ? <LoadError onRetry={retry}>{hub.channel.failed}</LoadError>
          : <EmptyState title={hub.noChannel} action={<ButtonLink variant="primary" to={CREATE_CHANNEL}>{hub.createChannel}</ButtonLink>} />}
      </Page>
    </PageArea>
  );
}
