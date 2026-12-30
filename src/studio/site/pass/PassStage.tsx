import React from 'react';
import type { Pass } from '../../../types/pass';
import { pass as copy } from '../../copy/pass';
import { Avatar, cn, Skeleton, Thumb } from '../../ui';
import { Link } from 'react-router-dom';
import { channelAddress, faceOf, type SiteChannel } from '../video';

/** The room a panel takes beside the picture. */
export const PANEL_PLACE = {
  tall: 'inset-x-0 bottom-0 top-[calc(56.25vw+var(--stage-top,0px))] rounded-t-2xl',
  wide: 'inset-y-3 right-3 w-[24.5rem] rounded-2xl',
};

export const passTitle = (pass: Pick<Pass, 'title'>): string => pass.title || copy.untitled;
/** The server says more about the channel than the lists do. */
export const channelOf = (pass: Pass) => pass.channel as unknown as SiteChannel | undefined;

export interface PassStageProps {
  pass?: Pass;
  /** The window is taller than a picture: the words go under it. */
  tall: boolean;
  /** A panel stands beside the words. */
  beside?: boolean;
  title: React.ReactNode;
  /** Under the title: who made it, what to do. */
  children: React.ReactNode;
}

/** A pass on its own picture, as large as the window. */
export function PassStage({ pass, tall, beside = false, title, children }: PassStageProps) {
  return (
    <div className={cn('absolute inset-0', tall && 'flex flex-col md:pt-[4.75rem]')}>
      <div className={cn(tall ? 'relative aspect-video w-full shrink-0' : 'absolute inset-0')}>
        {pass && <Thumb src={pass.videos?.[0]?.thumbnail_url} alt="" eager fallback={<></>} className="absolute inset-0 aspect-auto size-full rounded-none" />}
      </div>
      {!tall && <span aria-hidden="true" className="st-shade absolute inset-x-0 bottom-0 h-4/5" />}
      <div className={cn('min-w-0 px-4 sm:px-6 lg:px-10', tall ? 'pt-5' : cn('absolute bottom-10 left-0', beside ? 'right-[25.5rem]' : 'right-0'))}>
        <h1 className="line-clamp-3 max-w-4xl break-words text-stage font-semibold text-st-fg">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** Who made the pass, and what stands beside the name. */
export function PassCreator({ pass, className, children }: { pass: Pass; className?: string; children?: React.ReactNode }) {
  const channel = channelOf(pass);
  if (!channel?.name) return null;
  return (
    <div className={cn('flex min-w-0 items-center gap-4', className)}>
      <Link to={channelAddress(channel)} className="flex min-w-0 items-center gap-2.5 rounded-lg text-ui font-medium text-st-fg underline-offset-2 hover:underline">
        <Avatar src={faceOf(channel)} name={channel.name} className="size-9 text-ui" /><span className="truncate">{channel.name}</span>
      </Link>
      {children}
    </div>
  );
}

export const PassStageSkeleton = () => (
  <div aria-hidden="true" className="absolute inset-0">
    <Skeleton className="absolute inset-0 rounded-none" />
    <div className="absolute bottom-10 left-4 space-y-5 sm:left-6 lg:left-10"><Skeleton className="h-14 w-[min(36rem,80vw)]" /><Skeleton className="h-9 w-40" /><Skeleton className="h-11 w-28 rounded-xl" /></div>
  </div>
);
