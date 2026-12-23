import React from 'react';
import { useGrowthMe } from '../../../hooks/useGrowth';
import { profile } from '../../copy/profile';
import { PageArea } from '../../shell/AppFrame';
import { ButtonLink, Figure, Figures, LoadError, Page, PageHeader } from '../../ui';
import { MissionList } from './MissionList';
import { PointsHistory } from './PointsHistory';

const text = profile.points;

/** The person's points: how many, what gives more, where they came from. */
export default function PointsPage() {
  const { data, isPending, isFetching, refetch } = useGrowthMe();
  return (
    <PageArea>
      <Page width="medium">
        <PageHeader title={text.title} actions={<ButtonLink to="/leaderboard">{text.leaderboard}</ButtonLink>} />
        {!data && !isPending
          ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>
          : data?.visibility.xpVisible !== false && <Figures><Figure size="lg" label={text.balance} loading={isPending} value={text.value(data?.balances.xp ?? 0)} /></Figures>}
        <MissionList />
        <PointsHistory />
      </Page>
    </PageArea>
  );
}
