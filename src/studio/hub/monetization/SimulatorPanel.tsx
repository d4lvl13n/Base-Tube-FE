import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { hubMonetization } from '../../copy/hubMonetization';
import { IconButton } from '../../ui';
import { SimulatorFields } from './SimulatorFields';
import { SimulatorResult } from './SimulatorResult';
import { useSimulation, type LinkedPass } from './useSimulation';

export type { LinkedPass };

const words = hubMonetization.simulator;

/** Room to leave on the right of the page while the panel is open (wide screens only). */
export const SIMULATOR_ROOM = 'xl:pr-[27rem]';

export interface SimulatorPanelProps {
  open: boolean;
  onClose: () => void;
  linked?: LinkedPass;
}

/**
 * The simulator beside a form that stays usable: a price is changed there, and what it earns is
 * read here. Not a dialog, so nothing behind it is blocked.
 */
export function SimulatorPanel({ open, ...rest }: SimulatorPanelProps) {
  return open ? <OpenPanel {...rest} /> : null;
}

function OpenPanel({ onClose, linked }: Omit<SimulatorPanelProps, 'open'>) {
  const simulation = useSimulation(linked);
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // The focus comes in with the panel, and goes back to its button unless it moved on to the form.
  useEffect(() => {
    const node = panel.current;
    const opener = document.activeElement as HTMLElement | null;
    node?.focus({ preventScroll: true });
    return () => {
      const now = document.activeElement;
      if ((!now || now === document.body || node?.contains(now)) && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A menu or a dialog open over it takes the key first.
      if (event.key === 'Escape' && !event.defaultPrevented) close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-[var(--st-page-bottom)] right-[var(--st-page-side)] top-[var(--st-page-top)] z-st-nav flex w-full max-w-[27rem] sm:p-2">
      <aside ref={panel} tabIndex={-1} data-state="open" aria-labelledby="simulator-title" className="st-panel pointer-events-auto flex w-full flex-col overflow-hidden bg-st-overlay shadow-st-float outline-none sm:rounded-2xl">
        <header className="flex shrink-0 items-center gap-4 px-5 pb-4 pt-4">
          <h2 id="simulator-title" className="min-w-0 flex-1 text-title font-semibold text-st-fg">{words.title}</h2>
          <IconButton size="sm" label={words.close} tooltip={false} className="-mr-1.5" onClick={onClose}><X aria-hidden="true" /></IconButton>
        </header>
        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain px-5 pb-5">
          <SimulatorResult simulation={simulation} />
          <SimulatorFields simulation={simulation} />
        </div>
      </aside>
    </div>
  );
}
