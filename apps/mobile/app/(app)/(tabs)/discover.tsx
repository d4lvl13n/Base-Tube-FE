import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { VideoSort } from '@basetube/api';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { FloatingBar, useBarTop } from '../../../src/site/bars';
import { coverOf, once, type SiteVideo } from '../../../src/site/content';
import { VideoLine, WallSkeleton } from '../../../src/site/Tile';
import { useWide, Wall } from '../../../src/site/Wall';
import { EmptyState, Segmented } from '../../../src/ui';

const words = copy.discover;
type Order = Extract<VideoSort, keyof typeof words.orders>;
const ORDERS = (Object.keys(words.orders) as Order[]).map((value) => ({ value, label: words.orders[value] }));
/** Whole groups of five on every page. */
const LIMIT = 20;
const hasPicture = (video: SiteVideo) => Boolean(coverOf(video));

export default function DiscoverScreen() {
  const wide = useWide();
  const barTop = useBarTop();
  const [order, setOrder] = useState<Order>('trending');
  const pages = useInfiniteQuery({
    queryKey: ['discovery', order],
    queryFn: ({ pageParam }) => api.discovery.getFeed({ page: pageParam, limit: LIMIT, sort: order, timeFrame: 'all' }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination?.hasMore ? (last.pagination.page ?? 1) + 1 : undefined),
  });
  const videos = useMemo(() => once<SiteVideo>(pages.data?.pages.flatMap(({ data }) => data ?? []) ?? []), [pages.data]);
  return (
    <View style={{ flex: 1 }}>
      <Wall
        // Another order is another wall: it begins at its first picture.
        key={order}
        items={videos}
        pages={pages}
        hasPicture={hasPicture}
        renderLine={(line) => <VideoLine line={line} wide={wide} fact={order === 'latest' ? 'age' : 'views'} />}
        skeleton={<WallSkeleton wide={wide} />}
        empty={<EmptyState title={words.none} />}
        failed={words.failed}
        moreFailed={words.moreFailed}
        bottom={barTop + 80}
      />
      <FloatingBar tab><Segmented label={words.order} value={order} options={ORDERS} onChange={setOrder} /></FloatingBar>
    </View>
  );
}
