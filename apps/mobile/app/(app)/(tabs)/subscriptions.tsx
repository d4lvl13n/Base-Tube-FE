import React, { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { SignInGate } from '../../../src/auth/SignInGate';
import { useMember } from '../../../src/auth/session';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { useBarTop } from '../../../src/site/bars';
import { ChannelWall } from '../../../src/site/ChannelWall';
import { once } from '../../../src/site/content';
import { Button, EmptyState, Page } from '../../../src/ui';

const words = copy.subscriptions;
const LIMIT = 24;

export default function SubscriptionsScreen() {
  const member = useMember();
  return member ? <Followed /> : <Page tab title={copy.nav.subscriptions}><SignInGate title={words.signedOut} /></Page>;
}

function Followed() {
  const router = useRouter();
  const barTop = useBarTop();
  const pages = useInfiniteQuery({
    queryKey: ['subscribed'],
    queryFn: ({ pageParam }) => api.channels.subscribed(pageParam, LIMIT),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.pagination?.hasMore ? all.length + 1 : undefined),
  });
  const channels = useMemo(() => once(pages.data?.pages.flatMap((page) => page.data ?? []) ?? []), [pages.data]);
  return (
    <ChannelWall
      channels={channels}
      pages={pages}
      empty={<EmptyState title={words.none} action={<Button variant="solid" label={words.find} onPress={() => router.push('/channels')} />} />}
      failed={words.failed}
      moreFailed={words.moreFailed}
      bottom={barTop + 24}
    />
  );
}
