import React from 'react';
import { Camera, EllipsisVertical, Forward, MessageSquareText, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import { project as text } from '../copy/project';
import { cn } from '../ui';

const words = text.youtube;

interface ShortProps { src: string; title: string; channel: string }

/** Where the player draws its own buttons and words, as parts of the 9:16 screen. */
const COVERED = ['inset-x-0 top-0 h-[10%]', 'bottom-0 left-0 right-[17%] h-[21%]', 'bottom-0 right-0 h-[56%] w-[17%]'];
const BUTTONS = [ThumbsUp, ThumbsDown, MessageSquareText, Forward];

/** A Short in the player of the YouTube app: the image fills the screen, with YouTube's buttons and words over it. */
export function ShortsPlayer({ src, title, channel, covered }: ShortProps & { covered: boolean }) {
  return (
    <div className="relative m-auto aspect-[9/16] w-[19rem] max-w-full shrink-0 overflow-hidden rounded-2xl text-white" style={{ background: '#000' }}> {/* design-check: allow YouTube's colors */}
      <img src={src} alt={words.thumbnail(title)} className="size-full object-cover" />
      {covered && <div role="img" aria-label={words.coveredSaid}>{COVERED.map((place) => <span key={place} className={cn('absolute bg-st-danger/60', place)} />)}</div>}
      <div aria-hidden="true" className="absolute inset-0 [filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.6))]">
        <div className="absolute right-3 top-4 flex gap-4 [&_svg]:size-5"><Search /><Camera /><EllipsisVertical /></div>
        <div className="absolute bottom-5 right-2.5 flex flex-col items-center gap-5 [&_svg]:size-6">
          {BUTTONS.map((Icon, index) => <Icon key={index} fill={index < 2 ? 'currentColor' : 'none'} />)}
          <span className="size-8 rounded-md bg-white/30" />
        </div>
        <div className="absolute bottom-5 left-3 right-[20%] space-y-2">
          <p className="flex items-center gap-2 text-[13px] font-medium">
            <span className="size-7 shrink-0 rounded-full bg-white/30" />
            <span className="min-w-0 truncate">{channel}</span>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] text-black">{words.subscribe}</span>
          </p>
          <p className="line-clamp-2 text-[13px] leading-[18px]">{title}</p>
        </div>
      </div>
    </div>
  );
}

/** The row of Shorts on the home page: the whole 9:16 image, with the title under it. */
export function ShortsRow({ src, title, colors }: Pick<ShortProps, 'src' | 'title'> & { colors: { title: string; blank: string } }) {
  return (
    <div className="m-auto grid w-full max-w-[46rem] grid-cols-2 gap-x-1 gap-y-6 sm:grid-cols-4">
      {[1, 0, 2, 3].map((key) => key ? (
        <div key={key} aria-hidden="true" className={cn(key > 1 && 'max-sm:hidden')}>
          <span className="block aspect-[9/16] rounded-xl" style={{ background: colors.blank }} />
          <span className="mt-3 block h-3.5 w-4/5 rounded" style={{ background: colors.blank }} />
        </div>
      ) : (
        <div key={key} className="min-w-0">
          <img src={src} alt={words.thumbnail(title)} className="aspect-[9/16] w-full rounded-xl object-cover" />
          <p className="mt-2 line-clamp-2 text-[16px] font-medium leading-[22px]" style={{ color: colors.title }}>{title}</p>
        </div>
      ))}
    </div>
  );
}
