import React, { useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { audit } from '../copy/audit';
import { buttonClass, IconButton, Skeleton, Thumb, Tooltip } from '../ui';

export interface AuditMediaProps {
  /** Null while its address is being found. */
  src: string | null;
  alt: string;
  onRemove?: () => void;
  /** The image can't be drawn. */
  onBroken?: () => void;
  /** The image's own address, to open it in a new tab. */
  original?: string | null;
  large?: boolean;
  onLarge?: (large: boolean) => void;
}

const over = 'bg-st-shell/80 text-st-fg hover:bg-st-shell';

/** The thumbnail being audited, whole, with its few actions in the corner. */
export function AuditMedia({ src, alt, onRemove, onBroken, original, large = false, onLarge }: AuditMediaProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;
  return (
    <div className="group/media relative">
      {src ? <Thumb src={src} alt={alt} fit="contain" eager onError={() => { setFailedSrc(src); onBroken?.(); }} /> : <Skeleton className="aspect-video rounded-lg" />}
      {failed && <p className="absolute inset-x-4 bottom-6 text-center text-ui-sm text-st-fg-2">{audit.source.noPreview}</p>}
      {onRemove && (
        <IconButton label={audit.source.remove} size="sm" onClick={onRemove} className={`absolute right-2 top-2 ${over}`}><X aria-hidden="true" /></IconButton>
      )}
      <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/media:opacity-100 coarse:opacity-100">
        {onLarge && (
          <IconButton label={large ? audit.result.smaller : audit.result.larger} size="sm" aria-pressed={large} onClick={() => onLarge(!large)} className={`hidden lg:inline-flex ${over}`}>
            {large ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
          </IconButton>
        )}
        {original && /^https?:/i.test(original) && (
          <Tooltip label={audit.result.original}>
            <a href={original} target="_blank" rel="noopener noreferrer" aria-label={audit.result.original} className={buttonClass({ variant: 'ghost', size: 'sm' }, `w-8 px-0 coarse:w-10 coarse:px-0 [&_svg]:size-4 ${over}`)}>
              <ExternalLink aria-hidden="true" />
            </a>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
