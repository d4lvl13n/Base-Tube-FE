import React, { useEffect, useState } from 'react';
import { cn } from '../ui';
import { brief as text } from '../copy/brief';
import type { ReferenceKind } from './useReferences';

const ZONES: ReferenceKind[] = ['subject', 'style', 'face', 'logo'];
const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types || []).includes('Files');

/** While a file is dragged over the page: four places to drop it, by what it is for. */
export function DropZones({ onDrop, disabled }: { onDrop: (kind: ReferenceKind, files: File[]) => void; disabled?: boolean }) {
  const [active, setActive] = useState(false);
  const [over, setOver] = useState<ReferenceKind | null>(null);
  useEffect(() => {
    if (disabled) return;
    let depth = 0;
    const enter = (event: DragEvent) => { if (carriesFiles(event)) { depth += 1; setActive(true); } };
    const leave = (event: DragEvent) => { if (carriesFiles(event)) { depth = Math.max(0, depth - 1); if (!depth) setActive(false); } };
    // Without this, a file dropped beside the box would replace the page.
    const hold = (event: DragEvent) => { if (carriesFiles(event)) event.preventDefault(); };
    const end = (event: DragEvent) => { hold(event); depth = 0; setActive(false); setOver(null); };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', hold);
    window.addEventListener('drop', end);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', hold);
      window.removeEventListener('drop', end);
    };
  }, [disabled]);
  if (!active || disabled) return null;
  return (
    <div className="absolute inset-0 z-10 grid grid-cols-2 gap-1.5 rounded-[inherit] bg-st-overlay p-1.5">
      {ZONES.map((kind) => (
        <div
          key={kind}
          onDragOver={(event) => { event.preventDefault(); setOver(kind); }}
          onDragLeave={() => setOver((current) => (current === kind ? null : current))}
          onDrop={(event) => { event.preventDefault(); onDrop(kind, Array.from(event.dataTransfer.files).filter((file) => file.type.startsWith('image/'))); }}
          className={cn('grid place-items-center rounded-xl px-3 text-center text-ui font-medium transition-colors duration-150', over === kind ? 'bg-st-fg text-st-shell' : 'bg-st-fill-hover text-st-fg-2')}
        >
          {text.dropKinds[kind]}
        </div>
      ))}
    </div>
  );
}
