import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ThumbnailAudit } from '../../types/ctr';
import { audit as copy } from '../copy/audit';
import { common } from '../copy/common';
import { LoadError, Sheet } from '../ui';
import { AuditDetails } from './AuditDetails';
import { AuditFrame } from './AuditFrame';
import { AuditMedia } from './AuditMedia';
import { AuditVerdict, VerdictSkeleton } from './AuditVerdict';

export interface AuditSheetProps {
  /** The audit in the address; empty when none is open. */
  id: string;
  /** From its row in the list. Undefined while the list is being read, null when no image was kept. */
  image: string | null | undefined;
  videoId?: string;
  load: (id: number) => Promise<ThumbnailAudit | null>;
  onClose: () => void;
}

/** A past audit, beside the list it came from. */
export function AuditSheet({ id, image, videoId, load, onClose }: AuditSheetProps) {
  // The panel keeps its content while it slides away.
  const last = useRef({ id, image, videoId });
  if (id) last.current = { id, image, videoId };
  const shown = last.current;
  return (
    <Sheet open={Boolean(id)} onOpenChange={(open) => { if (!open) onClose(); }} title={copy.history.opened} size={shown.image === null ? 'md' : 'xl'}>
      {shown.id && <SavedAudit key={shown.id} {...shown} load={load} />}
    </Sheet>
  );
}

function SavedAudit({ id, image, videoId, load }: Omit<AuditSheetProps, 'onClose'>) {
  const [state, setState] = useState<ThumbnailAudit | 'loading' | 'failed'>('loading');
  const [large, setLarge] = useState(false);
  const alive = useRef(true);
  const read = useCallback(async () => {
    setState('loading');
    const number = Number(id);
    const audit = Number.isInteger(number) ? await load(number) : null;
    if (alive.current) setState(audit ?? 'failed');
  }, [id, load]);
  useEffect(() => { alive.current = true; void read(); return () => { alive.current = false; }; }, [read]);

  if (state === 'failed') return <LoadError onRetry={() => void read()}>{copy.history.openFailed}</LoadError>;
  const media = image !== null && <AuditMedia src={image ?? null} alt={copy.result.image} original={image} large={large} onLarge={setLarge} />;
  // The small copy of an uploaded image is there to recognise it: too small to make a thumbnail from.
  const usable = image?.startsWith('data:') ? null : image;
  if (state === 'loading') return <AuditFrame bare media={media}><VerdictSkeleton label={common.loading} /></AuditFrame>;
  return (
    <div className="space-y-10">
      <AuditFrame bare media={media} large={large}><AuditVerdict audit={state} subject={{ image: usable, videoId }} /></AuditFrame>
      <AuditDetails audit={state} />
    </div>
  );
}
