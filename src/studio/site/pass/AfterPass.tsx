import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { passApi } from '../../../api/pass';
import { usePurchasedPasses } from '../../../hooks/usePass';
import type { Channel } from '../../../types/channel';
import type { Pass } from '../../../types/pass';
import type { Video } from '../../../types/video';
import { pass as copy } from '../../copy/pass';
import { PASSES_OPEN } from '../../hub/entry';
import { Grid } from '../Grid';
import { PassTile } from '../PassTile';
import { MoreVideos } from '../watch/MoreVideos';

const words = copy.watch;
/** One line of the grid, on the widest window. */
const LINE = 5;

/** Where to go from a pass: the others one has, what else its creator made, then the rest of the site. */
export function AfterPass({ pass, channel, siblings }: { pass: Pass; channel?: Channel; siblings: readonly Video[] }) {
  const { data: mine } = usePurchasedPasses();
  const { data: made } = useQuery({
    queryKey: ['channel-passes', channel?.id],
    queryFn: () => passApi.discoverPasses({ channel_id: String(channel!.id), limit: 24 }),
    enabled: PASSES_OPEN && Boolean(channel),
    staleTime: 60_000,
  });
  const owned = (mine ?? []).filter(({ id }) => id !== pass.id);
  const known = new Set([pass.id, ...owned.map(({ id }) => id)]);
  const others = (made?.data ?? []).filter(({ id }) => !known.has(id)).slice(0, LINE);
  return (
    <div className="space-y-12">
      {owned.length > 0 && <Passes title={words.yours}>{owned.slice(0, LINE).map((one) => <PassTile key={one.id} pass={one} owned />)}</Passes>}
      {channel && others.length > 0 && <Passes title={words.sameCreator(channel.name)}>{others.map((one) => <PassTile key={one.id} pass={one} />)}</Passes>}
      <MoreVideos channel={channel} siblings={siblings} />
    </div>
  );
}

const Passes = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section><h2 className="mb-4 truncate text-heading font-semibold text-st-fg">{title}</h2><Grid>{children}</Grid></section>
);
