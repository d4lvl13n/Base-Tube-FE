import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Command, Flag, Heart, Info, MessageCircle, Pencil, Share2, X } from 'lucide-react';
import { reportVideo } from '../../../api/report';
import { recordShareAction } from '../../../api/shareApi';
import { useLikes } from '../../../hooks/useLikes';
import { useSignedInAction } from '../../../hooks/useSignedInAction';
import type { Video } from '../../../types/video';
import { watch } from '../../copy/watch';
import { useSession } from '../../shell/useSession';
import { cn, toast } from '../../ui';
import { useViewport } from '../../useViewport';
import { ReportDialog } from './ReportDialog';
import { ShareDialog, watchUrl } from './ShareDialog';
import type { StagePanelName } from './StagePanel';

const words = watch.wheel;
/** Pixels from the round button to the actions: far enough apart for a name under each. */
const RADIUS = 184;

interface Action {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Shown in place of the name's second line: how many. */
  count?: number;
  on?: boolean;
  run: () => void;
  /** The wheel stays: a like is often followed by something else. */
  stays?: boolean;
}

export interface WheelProps {
  video: Video;
  /** Undefined until it is known: nobody is offered to report their own video. */
  owner?: boolean;
  comments: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPanel: (panel: StagePanelName) => void;
  className?: string;
}

/** One round button that holds everything a person can do with the video, on an arc around it. */
export function Wheel({ video, owner, comments, open, onOpenChange, onPanel, className }: WheelProps) {
  const id = String(video.id);
  const navigate = useNavigate();
  const whenSignedIn = useSignedInAction();
  const { isLiked, toggle } = useLikes(id, { member: useSession() === 'member' });
  const phone = useViewport() === 'phone';
  const [dialog, setDialog] = useState<'share' | 'report' | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const closeDialog = (next: boolean) => { if (!next) setDialog(null); };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      onOpenChange(false);
      button.current?.focus({ preventScroll: true });
    };
    const onPress = (event: PointerEvent) => { if (!place.current?.contains(event.target as Node)) onOpenChange(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onPress); };
  }, [open, onOpenChange]);

  /** A phone has its own window for sharing, with the person's own apps. */
  const share = async () => {
    if (!phone || !navigator.share) return setDialog('share');
    try {
      await navigator.share({ title: video.title, url: watchUrl(id) });
      void recordShareAction(id, 'native');
    } catch (reason) {
      if ((reason as Error).name !== 'AbortError') setDialog('share');
    }
  };

  const actions: Action[] = [
    { key: 'like', label: isLiked ? words.liked : words.like, icon: Heart, count: video.likes_count ?? 0, on: isLiked, stays: true, run: () => whenSignedIn(() => { if (!toggle.isPending) toggle.mutate(undefined, { onError: () => { toast.error(watch.like.failed); } }); }) },
    { key: 'comments', label: words.comments, icon: MessageCircle, count: comments, run: () => onPanel('comments') },
    { key: 'details', label: words.details, icon: Info, run: () => onPanel('details') },
    { key: 'share', label: words.share, icon: Share2, run: () => void share() },
    ...(owner ? [{ key: 'edit', label: words.edit, icon: Pencil, run: () => navigate(`/creator-hub/videos?highlight=${id}`) }] : []),
    ...(owner === false ? [{ key: 'report', label: words.report, icon: Flag, run: () => whenSignedIn(() => setDialog('report')) }] : []),
  ];
  /** From the left of the button to right above it. */
  const at = (index: number) => {
    const angle = Math.PI - (index / (actions.length - 1)) * (Math.PI / 2);
    return { x: Math.round(Math.cos(angle) * RADIUS), y: Math.round(-Math.sin(angle) * RADIUS) };
  };

  return (
    <div ref={place} className={cn('size-14', className)}>
      {open && actions.map(({ key, label, icon: Icon, count, on, run, stays }, index) => {
        const { x, y } = at(index);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => { run(); if (!stays) onOpenChange(false); }}
            style={{ '--x': `${x}px`, '--y': `${y}px`, '--i': index } as React.CSSProperties}
            className="st-fan group absolute left-1/2 top-1/2 -ml-9 -mt-6 flex w-[4.5rem] flex-col items-center gap-1.5 rounded-xl text-ui-xs font-medium text-st-fg"
          >
            <span className={cn('grid size-12 place-items-center rounded-full shadow-st-float transition-[background-color,transform] duration-150 ease-st-out group-active:scale-95', on ? 'bg-st-fg text-st-shell' : 'bg-st-overlay group-hover:bg-st-line-strong')}>
              <Icon aria-hidden="true" className={cn('size-5', on && 'fill-current')} />
            </span>
            <span className="whitespace-nowrap tabular-nums">{label}{count ? ` ${count.toLocaleString('en-US')}` : ''}</span>
          </button>
        );
      })}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={open ? words.close : words.open}
        onClick={() => onOpenChange(!open)}
        className="relative grid size-14 place-items-center rounded-full bg-st-accent text-st-accent-ink shadow-st-float transition-[background-color,transform] duration-150 ease-st-out hover:bg-st-accent-hover active:scale-95"
      >
        {open ? <X aria-hidden="true" className="size-6" /> : <Command aria-hidden="true" className="size-6" />}
      </button>
      <ShareDialog open={dialog === 'share'} onOpenChange={closeDialog} videoId={id} title={video.title} />
      <ReportDialog open={dialog === 'report'} onOpenChange={closeDialog} subject="video" onSend={(reason) => reportVideo(id, reason)} />
    </div>
  );
}
