import React from 'react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { Channel } from '../../../types/channel';
import { common } from '../../copy/common';
import { hubChannels } from '../../copy/hubChannels';
import { PageArea } from '../../shell/AppFrame';
import PageLoading from '../../shell/PageLoading';
import { Avatar, ButtonLink, EmptyState, LoadError, Page, PageHeader, Table, type TableColumn } from '../../ui';
import { CREATE_CHANNEL } from '../nav';
import { settingsOf } from './addresses';
import { ChannelSettings } from './ChannelSettings';

const text = hubChannels.list;
/** A channel made a moment ago has no figures until the list is read again. */
const count = (value?: number) => value?.toLocaleString('en-US') ?? <span className="text-st-fg-3">{common.notLoaded}</span>;

const COLUMNS: ReadonlyArray<TableColumn<Channel>> = [
  {
    key: 'name',
    header: text.channel,
    cell: ({ name, handle, channel_image_url: image }) => (
      <span className="flex items-center gap-3 py-1">
        <Avatar src={image} name={name} className="size-9" />
        <span className="min-w-0">
          <span className="block truncate">{name}</span>
          <span className="block truncate text-ui-sm font-normal text-st-fg-2">@{handle}</span>
        </span>
      </span>
    ),
  },
  { key: 'subscribers', header: text.subscribers, align: 'end', cell: ({ subscribers_count }) => count(subscribers_count) },
  { key: 'videos', header: text.videos, align: 'end', from: 'sm', cell: ({ videos_count }) => count(videos_count) },
];

/** The creator's channels. With a single one there is nothing to choose: its settings are the page. */
export default function ChannelsPage() {
  const { channels, isLoading, isError, retry } = useChannelSelection();
  if (channels.length === 1) return <ChannelSettings key={channels[0].id} channel={channels[0]} />;
  const create = <ButtonLink variant="primary" to={CREATE_CHANNEL}>{hubChannels.create}</ButtonLink>;
  return (
    <PageArea>
      <Page width="medium">
        {/* One channel or several: the page is not known yet, so no half of it is drawn. */}
        {isLoading ? <PageLoading /> : (
          <>
            <PageHeader title={hubChannels.title} actions={channels.length > 0 && create} />
            {channels.length > 0 ? <Table label={hubChannels.title} columns={COLUMNS} rows={channels} rowKey={({ id }) => String(id)} to={({ id }) => settingsOf(id)} />
              : isError ? <LoadError onRetry={retry}>{hubChannels.failed}</LoadError>
              : <EmptyState title={hubChannels.none} action={create} />}
          </>
        )}
      </Page>
    </PageArea>
  );
}
