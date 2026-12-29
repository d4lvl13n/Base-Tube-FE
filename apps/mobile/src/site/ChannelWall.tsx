import React from 'react';
import type { Channel } from '@basetube/api';
import { bannerOf } from './content';
import { ChannelTile, ChannelWallSkeleton, type ChannelFact } from './Tile';
import { Wall, type Pages } from './Wall';

const hasPicture = (channel: Channel) => Boolean(bannerOf(channel));

export interface ChannelWallProps {
  channels: readonly Channel[];
  pages: Pages;
  fact?: ChannelFact;
  empty: React.ReactElement;
  failed: string;
  moreFailed: string;
  bottom: number;
}

/** Every channel on its own picture, the first one larger. */
export const ChannelWall = ({ channels, fact = 'subscribers', ...rest }: ChannelWallProps) => (
  <Wall single items={channels} hasPicture={hasPicture} renderLine={({ items: [channel] }, index) => <ChannelTile channel={channel} fact={fact} large={index === 0} />} skeleton={<ChannelWallSkeleton />} {...rest} />
);
