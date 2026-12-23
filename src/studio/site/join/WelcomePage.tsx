import React, { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import '@fontsource-variable/geist/index.css';
import { useFeaturedVideos } from '../../../hooks/useHomeData';
import { join } from '../../copy/join';
import { site } from '../../copy/site';
import PageLoading from '../../shell/PageLoading';
import { usePageTitle } from '../../usePageTitle';
import { coverOf } from '../../video';
import { ChannelGround } from '../channels/ChannelWall';
import { HOME } from '../nav';
import type { SiteVideo } from '../video';
import { cardLink } from '../VideoCard';
import { TileShade } from '../wall/Tile';
import { usePendingReferral } from './referral';
import { forgetReturn, savedReturn } from './returnTo';
import '../../ui/studio.css';

const words = join.welcome;
const UPLOAD = '/creator-hub/uploads';

/**
 * The first page of a new account. Who came from a page goes straight back to it. The others choose:
 * the window is cut in two, each half opens one side of Base.Tube.
 */
export default function WelcomePage() {
  const ready = usePendingReferral();
  const [to] = React.useState(savedReturn);
  useEffect(() => { if (ready) forgetReturn(); }, [ready]);
  if (!to) return <Choice />;
  return ready ? <Navigate to={to} replace /> : <PageLoading />;
}

function Choice() {
  usePageTitle(words.title, site.product);
  const { data = [] } = useFeaturedVideos();
  const [watch, publish] = (data as SiteVideo[]).map(coverOf).filter(Boolean);
  return (
    <main className="studio flex min-h-dvh flex-col bg-st-shell">
      <h1 className="px-5 py-6 text-center text-heading font-semibold text-st-fg sm:py-8 sm:text-display">{words.title}</h1>
      <div className="grid flex-1 gap-1.5 p-1.5 pt-0 md:grid-cols-2">
        <Half to={HOME} picture={watch}>{words.watch}</Half>
        <Half to={UPLOAD} picture={publish}>{words.publish}</Half>
      </div>
    </main>
  );
}

const Half = ({ to, picture, children }: { to: string; picture?: string; children: React.ReactNode }) => (
  <div className="group relative isolate min-h-60 overflow-hidden rounded-xl bg-st-well">
    <ChannelGround src={picture} eager className="absolute inset-0" />
    <TileShade large />
    <p className="absolute inset-x-0 bottom-0 p-5 text-hero font-semibold text-st-fg sm:p-8 sm:text-stage"><Link to={to} className={cardLink}>{children}</Link></p>
  </div>
);
