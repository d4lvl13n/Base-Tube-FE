import React, { useId, useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import { thumbnailMediaUrl } from '../../utils/thumbnailMediaUrl';
import { channelStyles as text } from '../copy/settings';
import { cn, IconButton, InfoTip, Skeleton, Spinner } from '../ui';

export interface ImageTileProps {
  label: string;
  info?: React.ReactNode;
  /** What the empty place says. */
  action: string;
  icon: React.ReactNode;
  /** An image is chosen, even while its picture loads or if it cannot be shown. */
  filled: boolean;
  src?: string | null;
  loading?: boolean;
  busy?: boolean;
  disabled?: boolean;
  fit?: 'cover' | 'contain';
  onFile: (file: File) => void;
  /** With both, a filled place gets a small button to empty it. */
  onRemove?: () => void;
  removeLabel?: string;
  /** What the picture shows, when the label does not say it. */
  alt?: string;
  /** To open the file picker from another button. */
  inputRef?: React.Ref<HTMLInputElement>;
  accept?: string;
  invalid?: boolean;
  className?: string;
  /** The shape of the picture. */
  frameClassName?: string;
}

/** One image, as large as it matters: click it, or drop a file on it, to choose or replace. */
export function ImageTile({ label, info, action, icon, filled, src, loading, busy, disabled, fit = 'cover', onFile, onRemove, removeLabel, alt = '', inputRef, accept = 'image/png,image/jpeg,image/webp', invalid, className, frameClassName }: ImageTileProps) {
  const id = useId();
  const [over, setOver] = useState(false);
  // The address that failed, not a flag to reset: a reset can come after the event it should come before.
  const [failed, setFailed] = useState<string | null>(null);
  const off = disabled || busy;
  const take = (files?: FileList | null) => { const file = files?.[0]; if (file && !off) onFile(file); };
  const picture = Boolean(src) && failed !== src;
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <div className="mb-1.5 flex min-h-5 items-center gap-1.5">
        <label htmlFor={id} className="text-ui-sm font-medium text-st-fg">{label}</label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </div>
      <span role="status" className="sr-only">{busy ? text.uploading : ''}</span>
      <div
        className={cn('relative min-h-0', frameClassName)}
        onDragOver={(event) => { if (off || !event.dataTransfer.types.includes('Files')) return; event.preventDefault(); event.stopPropagation(); setOver(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
        onDrop={(event) => { if (!event.dataTransfer.files.length) return; event.preventDefault(); event.stopPropagation(); setOver(false); take(event.dataTransfer.files); }}
      >
        <label
          htmlFor={id}
          className={cn(
            'group/tile absolute inset-0 grid cursor-pointer place-items-center overflow-hidden rounded-xl bg-st-fill text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus',
            over && 'bg-st-fill-active text-st-fg',
            off && 'cursor-not-allowed',
          )}
        >
          <input
            ref={inputRef}
            id={id}
            type="file"
            className="sr-only"
            accept={accept}
            disabled={off}
            aria-invalid={invalid || undefined}
            onChange={(event) => { take(event.target.files); event.target.value = ''; }}
          />
          {picture && (
            <img
              src={thumbnailMediaUrl(src!)}
              alt={alt}
              draggable={false}
              onError={() => setFailed(src!)}
              className={cn('absolute inset-0 size-full transition-opacity duration-150', fit === 'contain' ? 'object-contain p-3' : 'object-cover', busy && 'opacity-50', over && 'opacity-40')}
            />
          )}
          {!picture && loading && !busy && <Skeleton className="absolute inset-0 rounded-xl" />}
          {!picture && !loading && !busy && (
            <span className="flex flex-col items-center gap-2 px-3 text-center text-ui-sm [&_svg]:size-5">
              {filled ? <ImageOff aria-hidden="true" /> : icon}
              {filled ? text.noPreview : action}
            </span>
          )}
          {busy && <span className="relative grid size-8 place-items-center rounded-full bg-st-overlay text-st-fg"><Spinner /></span>}
        </label>
        {filled && !busy && onRemove && removeLabel && (
          <IconButton size="sm" label={removeLabel} tooltip={false} disabled={disabled} onClick={onRemove} className="absolute right-1.5 top-1.5 size-7 rounded-full bg-st-overlay text-st-fg hover:bg-st-raised coarse:size-10"><X aria-hidden="true" /></IconButton>
        )}
      </div>
    </div>
  );
}
