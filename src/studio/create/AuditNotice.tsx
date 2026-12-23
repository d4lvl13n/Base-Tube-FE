import React, { useState } from 'react';
import type { StudioAuditSource } from '../../utils/studioAudit';
import { Button } from '../ui';
import { create as text } from '../copy/create';

export interface AuditNoticeProps {
  audit: StudioAuditSource;
  onUse?: (src: string) => void;
  using?: boolean;
  disabled?: boolean;
  /** Four photos are already chosen. */
  full?: boolean;
  failed?: boolean;
}

/** The thumbnail this text came from, after an audit, and the way to use it as a photo. */
export function AuditNotice({ audit, onUse, using, disabled, full, failed }: AuditNoticeProps) {
  const [broken, setBroken] = useState(false);
  const missing = broken || audit.missingImage;
  const problem = failed ? text.auditFailed : missing ? text.auditMissing : full && audit.image ? text.auditFull : null;
  if (!audit.image && !missing) return null;
  return (
    <section aria-label={text.auditTitle} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-st-fill p-2 pr-4">
      {audit.image && !broken && (
        <img src={audit.image} alt={text.auditImage} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="aspect-video h-14 rounded-lg bg-st-well object-contain" />
      )}
      <div className="min-w-0 flex-1 basis-40 px-2 text-ui-sm">
        <h2 className="font-medium text-st-fg">{text.auditTitle}</h2>
        {problem && <p role={failed ? 'alert' : 'status'} className="mt-0.5 text-st-warning-fg">{problem}</p>}
      </div>
      {audit.image && !broken && onUse && !full && <Button size="sm" disabled={disabled} loading={using} onClick={() => onUse(audit.image!)}>{text.auditUse}</Button>}
    </section>
  );
}
