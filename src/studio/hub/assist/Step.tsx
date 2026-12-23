import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { common } from '../../copy/common';
import { IconButton, InfoTip } from '../../ui';

/**
 * One step inside a panel. It is made when first opened and kept when the creator goes back,
 * so what was written or created in it is still there. The focus goes in with it, and back to the
 * button that opened it.
 */
export function Step({ open, children }: { open: boolean; children: React.ReactNode }) {
  const [opened, setOpened] = useState(open);
  const box = useRef<HTMLDivElement>(null);
  if (open && !opened) setOpened(true);
  useEffect(() => {
    const title = open ? box.current?.querySelector<HTMLElement>('[data-step-title]') : null;
    if (!title) return undefined;
    const opener = document.activeElement as HTMLElement | null;
    title.focus({ preventScroll: true });
    return () => { if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true }); };
  }, [open]);
  return opened ? <div ref={box} hidden={!open}>{children}</div> : null;
}

/** The name of the step and the way back. */
export function StepHeader({ title, info, onBack }: { title: string; info?: React.ReactNode; onBack: () => void }) {
  return (
    <div className="mb-5 flex min-h-8 items-center gap-2">
      <IconButton size="sm" label={common.back} onClick={onBack} className="-ml-1.5"><ArrowLeft aria-hidden="true" /></IconButton>
      <h3 data-step-title tabIndex={-1} className="text-title font-semibold text-st-fg outline-none">{title}</h3>
      {info && <InfoTip label={title}>{info}</InfoTip>}
    </div>
  );
}
