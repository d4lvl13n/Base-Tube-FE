import React, { useId, useState } from 'react';
import { FileText, ImagePlus, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { IconButton } from './IconButton';
import { InfoTip } from './InfoTip';
import { Spinner } from './Spinner';

export interface ImageFieldProps {
  label: string;
  /** What the empty box says: "Add a photo". */
  action: string;
  /** Needed with `onRemove`. */
  removeLabel?: string;
  onFile: (file: File) => void;
  onRemove?: () => void;
  /** A picture of the chosen file. */
  preview?: React.ReactNode;
  /** The name of the chosen file; its presence means something is chosen. */
  name?: string | null;
  accept?: string;
  kind?: 'image' | 'file';
  busy?: boolean;
  disabled?: boolean;
  error?: React.ReactNode;
  info?: React.ReactNode;
  className?: string;
}

/** One file: click, drop or paste it. The box keeps its size from empty to filled. */
export function ImageField({ label, action, removeLabel, onFile, onRemove, preview, name, accept = 'image/png,image/jpeg,image/webp', kind = 'image', busy = false, disabled = false, error, info, className }: ImageFieldProps) {
  const id = useId();
  const [over, setOver] = useState(false);
  const off = disabled || busy;
  const take = (list?: FileList | null) => { const file = list?.[0]; if (file && !off) onFile(file); };
  const Icon = kind === 'image' ? ImagePlus : FileText;
  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-1.5 flex min-h-5 items-center gap-1.5">
        <label htmlFor={id} className="text-ui-sm font-medium text-st-fg">{label}</label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </div>
      <div
        className="relative"
        onDragOver={(event) => { if (off || !event.dataTransfer.types.includes('Files')) return; event.preventDefault(); event.stopPropagation(); setOver(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
        onDrop={(event) => { if (!event.dataTransfer.files.length) return; event.preventDefault(); event.stopPropagation(); setOver(false); take(event.dataTransfer.files); }}
        onPaste={(event) => { if (event.clipboardData.files.length) { event.preventDefault(); take(event.clipboardData.files); } }}
      >
        <label
          htmlFor={id}
          className={cn(
            'flex h-16 w-full cursor-pointer items-center gap-3 rounded-lg bg-st-fill p-2 pr-12 text-ui-sm text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus',
            over && 'bg-st-fill-active text-st-fg',
            off && 'cursor-not-allowed opacity-50',
          )}
        >
          <input
            id={id}
            type="file"
            className="sr-only"
            accept={accept}
            disabled={off}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => { take(event.target.files); event.target.value = ''; }}
          />
          <span className="relative grid h-12 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-md bg-st-well text-st-fg-3 [&_img]:absolute [&_img]:inset-0 [&_img]:size-full [&_img]:object-contain">
            {busy ? <Spinner /> : preview || <Icon aria-hidden="true" className="size-5" />}
          </span>
          <span className="min-w-0 truncate">{name || action}</span>
        </label>
        {name && onRemove && removeLabel && (
          <IconButton size="sm" label={removeLabel} tooltip={false} disabled={off} onClick={onRemove} className="absolute right-2 top-4"><X aria-hidden="true" /></IconButton>
        )}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{error}</p>}
    </div>
  );
}
