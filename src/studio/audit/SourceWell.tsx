import React, { useEffect, useId, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { audit } from '../copy/audit';
import { buttonClass, cn, Input, YouTubeLogo } from '../ui';
import { IMAGE_TYPES } from './source';

export interface SourceDropProps {
  active: boolean;
  onFile: (file: File) => boolean;
  onLink: (text: string) => boolean;
  children: React.ReactNode;
}

const isField = (target: EventTarget | null) => target instanceof HTMLElement && Boolean(target.closest('input, textarea, [contenteditable="true"]'));

/** Around the thumbnail's place: an image dropped on it, or an image or a link pasted anywhere on the page. */
export function SourceDrop({ active, onFile, onLink, children }: SourceDropProps) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!active) return;
    const paste = (event: ClipboardEvent) => {
      const file = event.clipboardData?.files[0];
      if (file) { event.preventDefault(); onFile(file); return; }
      const text = event.clipboardData?.getData('text/plain') ?? '';
      if (!isField(event.target) && /^\s*https?:\/\/\S+\s*$/i.test(text)) { event.preventDefault(); onLink(text); }
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [active, onFile, onLink]);
  return (
    <div
      data-over={over}
      className="group/drop"
      onDragOver={(event) => { if (!active || !event.dataTransfer.types.includes('Files')) return; event.preventDefault(); setOver(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(event) => {
        const file = event.dataTransfer.files[0];
        setOver(false);
        if (!active || !file) return;
        event.preventDefault();
        onFile(file);
      }}
    >
      {children}
    </div>
  );
}

export interface SourceWellProps {
  chooser: React.RefObject<HTMLInputElement>;
  error: string | null;
  onFile: (file: File) => boolean;
  onLink: (text: string) => boolean;
  onEdit: () => void;
}

/** The empty place of the thumbnail: choose a file, or paste a link. */
export function SourceWell({ chooser, error, onFile, onLink, onEdit }: SourceWellProps) {
  const [link, setLink] = useState('');
  const id = useId();
  const send = () => { if (link.trim()) onLink(link); };
  return (
    <div
      onClick={(event) => { if (event.target === event.currentTarget) chooser.current?.click(); }}
      className={cn(
        'flex aspect-video cursor-pointer flex-col items-center justify-center gap-3 rounded-lg bg-st-fill p-4 text-center transition-colors duration-150',
        'group-data-[over=true]/drop:bg-st-fill-active',
      )}
    >
      <p className="pointer-events-none text-title font-semibold text-st-fg coarse:hidden">{audit.source.drop}</p>
      <label className={buttonClass({}, 'cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus')}>
        <ImagePlus aria-hidden="true" />
        {audit.source.choose}
        <input
          ref={chooser}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          className="sr-only"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) onFile(file); }}
        />
      </label>
      <div className="relative w-full max-w-72">
        <YouTubeLogo label="" className="pointer-events-none absolute left-3 top-1/2 h-3 w-auto -translate-y-1/2" />
        <Input
          type="url"
          inputMode="url"
          value={link}
          aria-label={audit.source.link}
          placeholder={audit.source.link}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pl-9"
          onChange={(event) => { setLink(event.target.value); onEdit(); }}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text/plain');
            if (!link && text && onLink(text)) event.preventDefault();
          }}
          onBlur={send}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); send(); } }}
        />
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-ui-xs text-st-danger-fg">{error}</p>}
    </div>
  );
}
