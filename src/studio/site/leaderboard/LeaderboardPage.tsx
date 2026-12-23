import React from 'react';
import { useGrowthLeaderboard } from '../../../hooks/useGrowth';
import { useMyId } from '../../../hooks/useMyId';
import type { GrowthLeaderboardEntry } from '../../../types/growth';
import { site } from '../../copy/site';
import { POINTS } from '../../profile/nav';
import { Avatar, Badge, ButtonLink, cn, EmptyState, FloatingBar, floatingItem, LoadError, Skeleton } from '../../ui';
import { several } from '../Grid';
import { useBarPlace } from '../useBarPlace';

const words = site.leaderboard;
const PEOPLE = 50;

type Mode = keyof typeof words.amount;
interface PlaceProps { entry: GrowthLeaderboardEntry; mode: Mode; mine: boolean }

/** The three places: the winner stands in the middle, and higher. Read in order, seen as a podium. */
const STEPS = [
  { place: 'order-2', step: 'h-44 sm:h-64 bg-st-overlay', face: 'size-24 sm:size-44 text-hero sm:text-stage' },
  { place: 'order-1', step: 'h-32 sm:h-44 bg-st-raised', face: 'size-16 sm:size-32 text-heading sm:text-hero' },
  { place: 'order-3', step: 'h-24 sm:h-32 bg-st-raised', face: 'size-16 sm:size-28 text-heading sm:text-hero' },
] as const;
const stepLines = 'flex items-end justify-center gap-1.5 sm:gap-3';
const stepClass = 'flex w-1/3 min-w-0 flex-col items-center';
const rowLine = 'flex items-center gap-4 rounded-xl px-3 sm:px-5';

const nameOf = ({ displayName, username }: GrowthLeaderboardEntry) => displayName || username;

/** Who has the most points: three on a podium, then the others. The place of the person signed in is marked. */
export default function LeaderboardPage() {
  const place = useBarPlace();
  return (
    <div className="mx-auto max-w-4xl px-4 pb-36 pt-6 sm:px-6 sm:pt-12">
      <h1 className="text-center text-heading font-semibold text-st-fg">{words.title}</h1>
      <Ranking />
      <FloatingBar className={place}><ButtonLink to={POINTS} className={cn(floatingItem, 'px-5')}>{words.mine}</ButtonLink></FloatingBar>
    </div>
  );
}

function Ranking() {
  const { data, isPending, isFetching, refetch } = useGrowthLeaderboard({ limit: PEOPLE });
  const me = useMyId();
  if (isPending) return <RankingSkeleton />;
  if (!data) return <LoadError className="mt-8" retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>;
  if (!data.visible) return <EmptyState title={words.hidden} />;
  if (!data.entries.length) return <EmptyState title={words.none} />;
  const places = data.entries.map((entry) => ({ key: entry.userId || entry.username, entry, mode: data.mode as Mode, mine: Boolean(me) && entry.userId === me }));
  const others = places.slice(STEPS.length);
  return (
    <>
      <ol aria-label={words.first} className={cn(stepLines, 'mt-10 sm:mt-14')}>
        {places.slice(0, STEPS.length).map(({ key, ...one }, index) => <Step key={key} {...one} index={index} />)}
      </ol>
      {others.length > 0 && <ol aria-label={words.others} className="mt-6 sm:mt-10">{others.map(({ key, ...one }) => <Row key={key} {...one} />)}</ol>}
    </>
  );
}

function Step({ entry, mode, mine, index }: PlaceProps & { index: number }) {
  const { place, step, face } = STEPS[index];
  return (
    <li className={cn('st-rise', stepClass, place)} style={{ animationDelay: `${(STEPS.length - 1 - index) * 90}ms` }}>
      <Avatar src={entry.profileImageUrl} name={nameOf(entry)} className={face} />
      <p className={cn('mt-3 line-clamp-2 max-w-full break-words px-1 text-center font-semibold text-st-fg', index === 0 ? 'text-title sm:text-display' : 'text-ui sm:text-heading')}>{nameOf(entry)}</p>
      {mine && <Badge className="mt-1.5">{words.you}</Badge>}
      <div className={cn('mt-3 flex w-full flex-col items-center rounded-t-2xl px-2 pt-3 text-center sm:mt-4 sm:pt-5', step)}>
        <span className="text-hero font-semibold tabular-nums text-st-fg sm:text-stage"><span className="sr-only">{words.rank} </span>{entry.rank}</span>
        <span className="mt-1 text-ui-sm tabular-nums text-st-fg-2 sm:text-title">{words.amount[mode](entry.score)}</span>
      </div>
    </li>
  );
}

const Row = ({ entry, mode, mine }: PlaceProps) => (
  <li className={cn(rowLine, 'min-h-16', mine && 'bg-st-fill-hover')}>
    <span className="w-8 shrink-0 text-heading font-semibold tabular-nums text-st-fg-3"><span className="sr-only">{words.rank} </span>{entry.rank}</span>
    <Avatar src={entry.profileImageUrl} name={nameOf(entry)} className="size-10 text-ui" />
    <span className="min-w-0 truncate text-title font-medium text-st-fg">{nameOf(entry)}</span>
    {mine && <Badge>{words.you}</Badge>}
    <span className="ml-auto shrink-0 text-ui tabular-nums text-st-fg-2">{words.amount[mode](entry.score)}</span>
  </li>
);

/** The same podium, empty. */
const RankingSkeleton = () => (
  <div aria-hidden="true">
    <div className={cn(stepLines, 'mt-10 sm:mt-14')}>
      {STEPS.map(({ place, step, face }) => (
        <div key={place} className={cn(stepClass, place)}><Skeleton className={cn('rounded-full', face)} /><Skeleton className="mt-4 h-5 w-24 max-w-full sm:h-6" /><div className={cn('mt-4 w-full rounded-t-2xl', step)} /></div>
      ))}
    </div>
    <div className="mt-6 sm:mt-10">{several(8, () => <div className={cn(rowLine, 'h-16')}><Skeleton className="h-5 w-8" /><Skeleton className="size-10 rounded-full" /><Skeleton className="h-5 w-40" /><Skeleton className="ml-auto h-4 w-20" /></div>)}</div>
  </div>
);
