import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { tips, type TipId } from '../copy/tips';
import { TipBubble, type TipBubbleProps } from '../ui';
import { isTipRead, leaveTip, markTipRead, offerTip, openTip, subscribeTips, tipsVersion } from './store';

/** The page settles, or the person stops writing, before a tip shows. */
const PAUSE_MS = 900;

export interface TipProps {
  id: TipId;
  /** The moment it helps. */
  when: boolean;
  /** It waits until this stops changing. */
  settle?: unknown;
  /** The part of the children it points at, as a selector. The whole by default. */
  at?: string;
  side?: TipBubbleProps['side'];
  /** Pressing the children shows the person found it alone: the tip is not needed any more. */
  untilUsed?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Around a control: explains it once per account, at the right moment, if it is in view. */
export function Tip({ id, when, settle, at, side, untilUsed, className, children }: TipProps) {
  const account = useStudioAccount();
  const by = useId();
  useSyncExternalStore(subscribeTips, tipsVersion);
  const wanted = when && !isTipRead(account, id);
  const current = openTip();
  const open = current?.by === by;
  const free = !current;

  const box = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!wanted) { setInView(false); return; }
    anchor.current = (at && box.current?.querySelector<HTMLElement>(at)) || box.current;
    if (!anchor.current) return;
    // Hidden at this width, or further down the page: not the moment.
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), { threshold: 0.9 });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, [wanted, at]);

  useEffect(() => {
    if (!wanted || !inView || !free) return;
    const timer = window.setTimeout(() => offerTip(account, id, by), PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [wanted, inView, free, settle, account, id, by]);
  useEffect(() => { if (open && !(wanted && inView)) leaveTip(by); }, [open, wanted, inView, by]);
  useEffect(() => () => leaveTip(by), [by]);

  return (
    <div ref={box} className={className} onClickCapture={untilUsed ? () => markTipRead(account, id) : undefined}>
      {children}
      <TipBubble open={open} onClose={() => markTipRead(account, id)} onAway={() => leaveTip(by)} anchor={anchor} side={side}>{tips.steps[id]}</TipBubble>
    </div>
  );
}
