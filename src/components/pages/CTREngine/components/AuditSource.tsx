import React, { useState } from 'react';
import { StudioAuditSource } from '../../../../utils/studioAudit';

export function AuditSource({ audit, onAttach, disabled }: {
  audit: StudioAuditSource;
  onAttach?: (src: string) => void;
  disabled?: boolean;
}) {
  const [unavailable, setUnavailable] = useState(false);
  const panel = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    // The audit CTA is at the bottom of a long page. Start at the recovered brief.
    panel.current?.scrollIntoView?.({ block: 'start' });
  }, []);
  return <section ref={panel} aria-label="Thumbnail audit" className="mb-6 flex scroll-mt-24 flex-wrap items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
    {audit.image && !unavailable && <img src={audit.image} alt="Audited thumbnail" referrerPolicy="no-referrer"
      className="h-24 w-40 rounded-lg object-contain" onError={() => setUnavailable(true)} />}
    <div className="min-w-0 flex-1 basis-52 space-y-1 break-words">
      <h2 className="font-semibold text-white">From your audit{audit.niche && ` · ${audit.niche}`}</h2>
      <p className="text-zinc-400">Review and edit your selected tips in Visual direction before generating.</p>
      {(unavailable || audit.missingImage) ? <p className="text-amber-200">Preview unavailable. Add the original as a subject photo after signing in.</p>
        : audit.image && <p className="text-zinc-400">This image is for comparison. {onAttach
          ? <button className="text-orange-400 underline disabled:opacity-50" type="button" disabled={disabled} onClick={() => onAttach(audit.image!)}>Upload as a subject reference</button>
          : 'Sign in to use it as a subject reference.'}</p>}
    </div>
  </section>;
}
