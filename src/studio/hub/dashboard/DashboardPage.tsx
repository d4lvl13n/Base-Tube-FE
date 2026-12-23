import React from 'react';
import type { Channel } from '../../../types/channel';
import { hub } from '../../copy/hub';
import PageLoading from '../../shell/PageLoading';
import { ButtonLink, EmptyState } from '../../ui';
import { ChannelPage } from '../ChannelPage';
import { ADD_VIDEOS, PASSES_OPEN } from '../nav';
import { LastWeek } from './LastWeek';
import { LatestVideos } from './LatestVideos';
import { PassSales } from './PassSales';
import { useLatestVideos } from './useLatestVideos';

/** The first page of the Creator Hub: the last 7 days of the chosen channel, then its latest videos. */
export default function DashboardPage() {
  return <ChannelPage title={hub.nav.dashboard}>{(channel) => <ChannelDashboard channel={channel} />}</ChannelPage>;
}

function ChannelDashboard({ channel }: { channel: Channel }) {
  const latest = useLatestVideos(String(channel.id));
  // Before the first video there is nothing to count: only the way to add it.
  if (latest.total === 0) return <EmptyState title={hub.latest.empty} action={<ButtonLink variant="primary" to={ADD_VIDEOS}>{hub.addVideos}</ButtonLink>} />;
  if (latest.isPending && !channel.videos_count) return <PageLoading />;
  return (
    <div className="space-y-8">
      <LastWeek channel={channel} />
      <LatestVideos latest={latest} />
      {PASSES_OPEN && <PassSales channelId={Number(channel.id)} />}
    </div>
  );
}
