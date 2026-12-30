import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { common } from '../../copy/common';
import { cn, IconButton } from '../../ui';

export type StagePanelName = 'comments' | 'details';

export interface StagePanelProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Stays in view under what scrolls: the button that decides. */
  footer?: React.ReactNode;
  className?: string;
}

/** Beside the video, which goes on and stays in full view: nothing is stopped or darkened. */
export function StagePanel({ title, onClose, children, footer, className }: StagePanelProps) {
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[data-layer="dialog"][data-state="open"]')) return;
      event.preventDefault();
      close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <aside ref={panel} tabIndex={-1} aria-label={title} className={cn('st-rise absolute z-20 flex flex-col overflow-hidden bg-st-overlay shadow-st-float outline-none', className)}>
      <header className="flex shrink-0 items-center justify-between gap-4 py-3 pl-5 pr-3">
        <h2 className="min-w-0 truncate text-title font-semibold tabular-nums text-st-fg">{title}</h2>
        <IconButton size="sm" label={common.close} tooltip={false} onClick={onClose}><X aria-hidden="true" /></IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-1">{children}</div>
      {footer && <footer className="shrink-0 border-t border-st-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
    </aside>
  );
}
