import React, { useState } from 'react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { Button, ButtonLink, ConfirmDialog, InfoTip, LoadError, Skeleton, toast, YouTubeLogo } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { settingsOf } from './addresses';
import { useYouTubeLink } from './useYouTubeLink';
import { goToYouTube } from './youtubeTrip';

const text = hubChannels.youtube;

function Line({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3 coarse:min-h-11">
      <span className="flex min-w-0 items-center gap-2.5 text-ui text-st-fg">
        <YouTubeLogo className="h-4 w-auto shrink-0" />
        <span className="min-w-0 break-words">{children}</span>
      </span>
      {action}
    </div>
  );
}

/** The account's YouTube connection, seen from one channel: on it, on another one, or not made yet. */
export function YouTubeSection({ channel }: { channel: Channel }) {
  const { channels } = useChannelSelection();
  const { data: link, isError, isFetching, refetch, disconnect } = useYouTubeLink(channel.handle);
  const [asking, setAsking] = useState<'connect' | 'disconnect' | null>(null);

  const onDisconnect = async () => {
    const cleanup = await disconnect();
    if (cleanup === 'pending') toast.info(text.disconnectedPending);
    else toast.success(text.disconnected);
  };

  const elsewhere = link?.on && link.on !== channel.handle ? link.on : null;
  const other = channels.find(({ handle }) => handle === elsewhere);
  const otherName = other?.name ?? `@${elsewhere}`;
  return (
    <section aria-label={text.title}>
      <div className="mb-3 flex items-center gap-1.5">
        <h2 className="text-title font-semibold text-st-fg">{text.title}</h2>
        <InfoTip label={text.title}>{PASSES_OPEN ? `${text.info} ${text.passes}` : text.info}</InfoTip>
      </div>
      {!link ? (
        isError && !isFetching
          ? <LoadError onRetry={() => void refetch()}>{text.unread}</LoadError>
          : <div role="status"><span className="sr-only">{text.loading}</span><Skeleton className="h-9 w-full coarse:h-11" /></div>
      ) : elsewhere ? (
        <Line action={<ButtonLink size="sm" to={settingsOf(other?.id ?? elsewhere)}>{text.open}</ButtonLink>}>
          {link.linked ? text.elsewhere(otherName) : text.onlyFor(otherName)}
        </Line>
      ) : link.linked ? (
        <Line action={<Button onClick={() => setAsking('disconnect')}>{text.disconnect}</Button>}>{link.title ?? text.unnamed}</Line>
      ) : (
        <Line action={<Button onClick={() => setAsking('connect')}>{text.connect}</Button>}><span className="text-st-fg-2">{text.off}</span></Line>
      )}

      <ConfirmDialog
        open={asking === 'connect'}
        onOpenChange={(open) => setAsking(open ? 'connect' : null)}
        title={text.connectTitle(channel.name)}
        description={text.connectBody}
        action={text.connect}
        tone="solid"
        onConfirm={() => goToYouTube(channel.id)}
        failed={text.didNotOpen}
      />
      <ConfirmDialog
        open={asking === 'disconnect'}
        onOpenChange={(open) => setAsking(open ? 'disconnect' : null)}
        title={text.disconnectTitle}
        description={PASSES_OPEN ? `${text.disconnectBody} ${text.disconnectPasses}` : text.disconnectBody}
        action={text.disconnect}
        onConfirm={onDisconnect}
        failed={text.disconnectFailed}
      />
    </section>
  );
}
