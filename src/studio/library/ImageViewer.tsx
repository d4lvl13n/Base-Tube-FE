import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { library } from '../copy/library';
import { cn, Dialog, DialogClose, IconButton, Thumb } from '../ui';

// In a form, the arrows would leave with what is being typed.
const FIELD = 'form, input, textarea, select, [contenteditable="true"], [role="radiogroup"], [role="listbox"]';
const SWIPE = 56;

export interface ImageViewerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  src?: string | null;
  onImageError?: () => void;
  /** The images before and after this one in the wall. */
  onPrevious?: () => void;
  onNext?: () => void;
  /** What can be done with the image. */
  children: React.ReactNode;
}

/** One image, as large as the window allows, and what can be done with it beside it (under it on a phone). */
export function ImageViewer({ open, onClose, title, src, onImageError, onPrevious, onNext, children }: ImageViewerProps) {
  const text = library.image;
  const closeButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement | null)?.closest?.(FIELD)) return;
      if (event.key === 'ArrowLeft') onPrevious?.();
      else if (event.key === 'ArrowRight') onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onPrevious, onNext]);

  const alone = !onPrevious && !onNext;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!next) onClose(); }}
      title={text.details}
      hideTitle
      initialFocus={closeButton}
      // Beside the panel, the window has the height of a 16:9 image: a video thumbnail fills its stage.
      className="h-[92dvh] sm:h-[min(88dvh,44rem)] sm:max-h-none sm:max-w-[min(94vw,100rem)] lg:h-[min(88dvh,calc((min(94vw,100rem)-20rem)*0.5625))]"
      bodyClassName="flex flex-col overflow-hidden p-0 pb-0 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_minmax(0,1fr)]"
    >
      <header className="flex shrink-0 items-start gap-1 px-4 py-3 lg:col-start-2 lg:row-start-1 lg:flex-wrap lg:px-5 lg:pb-5 lg:pt-4">
        <h2 className={cn('order-1 mr-2 line-clamp-2 min-w-0 flex-1 self-center break-words text-ui font-semibold text-st-fg lg:line-clamp-4 lg:text-title', !alone && 'lg:order-3 lg:mr-0 lg:mt-4 lg:basis-full')}>{title}</h2>
        {!alone && (
          <div className="order-2 flex lg:order-1 lg:-ml-2 lg:mr-auto">
            <IconButton size="sm" label={text.previous} tooltip={false} disabled={!onPrevious} onClick={onPrevious}><ChevronLeft aria-hidden="true" /></IconButton>
            <IconButton size="sm" label={text.next} tooltip={false} disabled={!onNext} onClick={onNext}><ChevronRight aria-hidden="true" /></IconButton>
          </div>
        )}
        <DialogClose asChild>
          <IconButton ref={closeButton} size="sm" label={text.close} tooltip={false} className="order-3 lg:order-2 lg:-mr-2 lg:ml-auto"><X aria-hidden="true" /></IconButton>
        </DialogClose>
      </header>
      <div
        className="relative min-h-0 flex-1 overflow-hidden bg-st-well lg:col-start-1 lg:row-span-2 lg:row-start-1"
        onTouchStart={(event) => { const { clientX: x, clientY: y } = event.touches[0]; touch.current = event.touches.length === 1 ? { x, y } : null; }}
        onTouchEnd={(event) => {
          const from = touch.current;
          touch.current = null;
          if (!from) return;
          const x = event.changedTouches[0].clientX - from.x;
          if (Math.abs(x) < SWIPE || Math.abs(x) < 2 * Math.abs(event.changedTouches[0].clientY - from.y)) return;
          if (x > 0) onPrevious?.(); else onNext?.();
        }}
      >
        <Thumb src={src} alt={title} fit="contain" eager onError={onImageError} className="absolute -inset-px aspect-auto rounded-none" />
      </div>
      <div className="max-h-[52dvh] shrink-0 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 lg:col-start-2 lg:row-start-2 lg:max-h-none lg:px-5 lg:pb-5 lg:pt-0">
        {children}
      </div>
    </Dialog>
  );
}
