import React from 'react';
import { Check, Circle, Clock, TriangleAlert } from 'lucide-react';
import { useSellingReadiness } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { ChannelReadiness, ReadinessItem, ReadinessState } from '../../../types/creatorBusiness';
import { cn, Disclosure, LoadError, Panel, ProgressBar, Skeleton } from '../../ui';
import { ARRIVAL_CLASS, useArrival } from './BusinessPage';
import { formatMomentDate, READINESS_ID, screenWords } from './businessFormat';
import { ReadinessAction } from './ReadinessAction';
import { allReady, readinessProgress } from './readinessView';

const words = hubBusiness.readiness;

const STATES: Record<ReadinessState, { icon: React.ReactNode; className: string }> = {
  done: { icon: <Check />, className: 'text-st-fg-3' },
  todo: { icon: <Circle />, className: 'text-st-fg' },
  waiting: { icon: <Clock />, className: 'text-st-fg-2' },
  basetube: { icon: <TriangleAlert />, className: 'text-st-warning-fg' },
};

/** One step: its name, and until it is done, what it is about and what to do. */
function Step({ item, channel, lead }: { item: ReadinessItem; channel: ChannelReadiness; lead: boolean }) {
  const done = item.state === 'done';
  const { icon, className } = STATES[item.state];
  const requested = item.key === 'approval' ? channel.review.requestedAt : null;
  return (
    <li className="flex gap-3 text-ui-sm">
      <span aria-hidden="true" className={cn('mt-0.5 shrink-0 [&_svg]:size-4', className)}>{icon}</span>
      <div className="min-w-0 flex-1 space-y-3 sm:flex sm:items-start sm:justify-between sm:gap-6 sm:space-y-0">
        <div className="min-w-0 space-y-1">
          <p className={done ? 'text-st-fg-2' : 'font-medium text-st-fg'}>
            {item.title}<span className="sr-only">, {words.states[item.state]}</span>
            {!item.required && !done && <span className="ml-2 font-normal text-st-fg-3">{words.optional}</span>}
          </p>
          {!done && <p className="text-st-fg-2">{screenWords(item.detail)}</p>}
          {item.basetubeReason && <p className="text-st-fg-2">{words.basetubeReason(item.basetubeReason)}</p>}
          {requested && <p className="text-st-fg-2">{words.review.requested(formatMomentDate(requested))}</p>}
        </div>
        {!done && <div className="shrink-0 sm:max-w-[50%]"><ReadinessAction item={item} channel={channel} lead={lead} /></div>}
      </div>
    </li>
  );
}

function Steps({ channel, lead }: { channel: ChannelReadiness; /** The step to do first. */ lead?: ReadinessItem }) {
  return <ul className="space-y-5">{channel.items.map((item) => <Step key={item.key} item={item} channel={channel} lead={item === lead} />)}</ul>;
}

/** One line for a channel that can sell; its steps stay behind it. */
const ReadyChannel = ({ channel, title, open }: { channel: ChannelReadiness; title: string; open?: boolean }) => (
  <Disclosure summary={title} defaultOpen={open}><Steps channel={channel} /></Disclosure>
);

/**
 * What stands between a creator and their first sale: each step, and the button that does it, or
 * BaseTube's reason and the way to answer. One quiet line once every channel can sell.
 */
export function SellingReadiness({ channelId, hasPass }: { channelId: number | null; /** False where the page already offers to create one. */ hasPass: boolean }) {
  const { data, isError, isFetching, refetch } = useSellingReadiness(channelId);
  const arrived = useArrival(READINESS_ID, Boolean(data));
  if (!data) {
    return isError
      ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
      : <Skeleton className="h-16 rounded-2xl" />;
  }
  const { channels } = data;
  if (!channels.length) return null;
  const several = channels.length > 1;
  const nameOf = (channel: ChannelReadiness) => (several ? `${channel.channelName}: ${words.ready}` : words.ready);

  if (allReady(channels)) {
    // "Ready to sell" would be false while nobody can buy anything on the platform.
    if (!data.salesEnabled) return null;
    return (
      <Panel id={READINESS_ID} aria-label={words.ready} className={ARRIVAL_CLASS} bodyClassName="px-5 py-1.5">
        {channels.map((channel) => <ReadyChannel key={channel.channelId} channel={channel} title={nameOf(channel)} open={arrived} />)}
      </Panel>
    );
  }

  const { done, total } = readinessProgress(channels);
  const lead = hasPass ? channels.flatMap(({ items }) => items).find((item) => item.required && item.state === 'todo') : undefined;
  return (
    <Panel
      id={READINESS_ID}
      className={ARRIVAL_CLASS}
      title={words.title}
      actions={<span className="text-ui-sm tabular-nums text-st-fg-2">{words.progress(done, total)}</span>}
    >
      <ProgressBar label={words.progressLabel} value={total ? (done / total) * 100 : 0} />
      <div className="mt-6 space-y-8">
        {channels.map((channel) => (
          channel.ready ? <ReadyChannel key={channel.channelId} channel={channel} title={nameOf(channel)} /> : (
            <section key={channel.channelId} aria-label={channel.channelName}>
              {several && <h3 className="mb-4 text-ui font-semibold text-st-fg">{channel.channelName}</h3>}
              <Steps channel={channel} lead={lead} />
            </section>
          )
        ))}
      </div>
    </Panel>
  );
}
