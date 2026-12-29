import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { ChannelSortOption } from '@basetube/api';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { FloatingBar } from '../../src/site/bars';
import { ChannelWall } from '../../src/site/ChannelWall';
import { once } from '../../src/site/content';
import { EmptyState, FloatingBack, Segmented } from '../../src/ui';

const words = copy.channels;
type Order = Extract<ChannelSortOption, keyof typeof words.orders>;
const ORDERS = (Object.keys(words.orders) as Order[]).map((value) => ({ value, label: words.orders[value] }));

export default function ChannelsScreen() {
  const [order, setOrder] = useState<Order>('subscribers_count');
  const pages = useInfiniteQuery({
    queryKey: ['channels', 'all', order],
    queryFn: ({ pageParam }) => api.channels.list({ page: pageParam, limit: 24, sort: order }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? (last.currentPage ?? 1) + 1 : undefined),
  });
  const channels = useMemo(() => once(pages.data?.pages.flatMap((page) => page.channels ?? []) ?? []), [pages.data]);
  return (
    <View style={{ flex: 1 }}>
      <ChannelWall key={order} channels={channels} pages={pages} fact={order === 'createdAt' ? 'joined' : 'subscribers'} empty={<EmptyState title={words.none} />} failed={words.failed} moreFailed={words.moreFailed} bottom={110} />
      <FloatingBack />
      <FloatingBar><Segmented label={words.order} value={order} options={ORDERS} onChange={setOrder} /></FloatingBar>
    </View>
  );
}
