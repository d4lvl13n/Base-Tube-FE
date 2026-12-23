import React from 'react';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import type { Channel } from '../../../types/channel';
import { Segmented, TabPanel, Tabs } from '../../ui';
import { ChannelPage } from '../ChannelPage';
import { type Period, useOpenVideo, useView, type View, VIEWS } from './address';
import { AudienceView } from './AudienceView';
import { InsightsView } from './insights/InsightsView';
import { OverviewView } from './OverviewView';
import { ReactionsView } from './ReactionsView';
import { VideoSheet } from './VideoSheet';
import { VideosView } from './VideosView';

const words = hubAnalytics;

/** The channel's statistics over one period, five views of them, and one video beside. */
export default function AnalyticsPage() {
  const { period, setPeriod, periods } = useView();
  return (
    <ChannelPage
      title={hub.nav.analytics}
      actions={<Segmented label={words.period.label} value={period} onChange={setPeriod} options={periods.map((value) => ({ value, label: words.period[value] }))} />}
    >
      {(channel) => <Statistics channel={channel} />}
    </ChannelPage>
  );
}

function Statistics({ channel }: { channel: Channel }) {
  const { view, setView, period, setPeriod } = useView();
  const video = useOpenVideo();
  const channelId = String(channel.id);
  // Outside the list of videos, `useView` never answers 90 days.
  const shared = { channelId, period: period as Period };
  const panels: Record<View, React.ReactNode> = {
    overview: <OverviewView channel={channel} period={shared.period} />,
    videos: <VideosView channel={channel} period={period} openVideo={video.videoId} onOpen={video.open} />,
    audience: <AudienceView {...shared} onPeriod={setPeriod} />,
    reactions: <ReactionsView {...shared} onOpenVideo={video.open} />,
    insights: <InsightsView key={period} {...shared} onOpenVideo={video.open} />,
  };
  return (
    <>
      <Tabs label={words.views.label} value={view} onChange={setView} items={VIEWS.map((value) => ({ value, label: words.views[value] }))}>
        {/* A closed view is not in the page: it asks the server for nothing. */}
        {VIEWS.map((value) => <TabPanel key={value} value={value} className="pt-6">{panels[value]}</TabPanel>)}
      </Tabs>
      <VideoSheet channelId={channelId} videoId={video.videoId} period={period} onClose={video.close} />
    </>
  );
}
