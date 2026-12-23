import React, { useRef } from 'react';
import { ImageOff, ImagePlus, Plus, RotateCcw, UserRound, X } from 'lucide-react';
import { thumbnailMediaUrl } from '../../utils/thumbnailMediaUrl';
import { cn, IconButton, Menu, MenuItem, MenuSeparator, Spinner } from '../ui';
import { brief as text } from '../copy/brief';
import type { ReferenceKind, References } from './useReferences';

/** The images in use, each with what it is for. Nothing is drawn while there is none. */
export function ReferenceTiles({ references, disabled, className }: { references: References; disabled?: boolean; className?: string }) {
  const { uploading } = references;
  if (!references.references.length && !uploading) return null;
  return (
    <ul aria-label={text.references} aria-busy={references.busy || undefined} className={cn('flex flex-wrap gap-2', className)}>
      {references.references.map((item) => (
        <li key={`${item.kind}-${item.id}`} className="group/tile relative">
          <span className="relative grid h-14 w-[4.5rem] place-items-center overflow-hidden rounded-lg bg-st-well text-st-fg-3">
            {item.asset
              ? <img src={thumbnailMediaUrl(item.asset.url)} alt={item.asset.originalName || text.kinds[item.kind]} className={cn('absolute inset-0 size-full', item.kind === 'logo' ? 'object-contain p-1.5' : 'object-cover')} />
              : item.failed ? <ImageOff aria-hidden="true" className="size-4" /> : <Spinner />}
          </span>
          <span className="mt-1 block text-center text-ui-xs text-st-fg-2">{text.kinds[item.kind]}</span>
          <button
            type="button"
            aria-label={text.removeKind(text.kinds[item.kind])}
            disabled={disabled || Boolean(uploading)}
            onClick={() => references.remove(item.kind, item.id)}
            className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-st-fg text-st-shell shadow-st-raised transition-transform duration-150 ease-st-out before:absolute before:-inset-2 before:content-[''] coarse:before:-inset-3 active:scale-90 disabled:opacity-40"
          >
            <X aria-hidden="true" strokeWidth={2.5} className="size-3" />
          </button>
        </li>
      ))}
      {uploading && (
        <li role="status" aria-label={text.uploading(uploading.count)}>
          <span className="grid h-14 w-[4.5rem] place-items-center rounded-lg bg-st-well"><Spinner /></span>
          <span className="mt-1 block text-center text-ui-xs text-st-fg-2">{text.kinds[uploading.kind]}</span>
        </li>
      )}
    </ul>
  );
}

const LogoMark = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><circle cx="8" cy="8" r="6" /><path d="M8 4.6 11 10H5z" /></svg>
);

export interface AddMenuProps {
  references: References;
  disabled?: boolean;
  /** More things to add, after the images. */
  children?: React.ReactNode;
}

/** The + button: photos, face and logo from the computer. */
export function AddMenu({ references, disabled, children }: AddMenuProps) {
  const inputs = useRef<Partial<Record<ReferenceKind, HTMLInputElement | null>>>({});
  const off = disabled || references.busy;
  const has = (kind: ReferenceKind) => references.references.some((item) => item.kind === kind);
  return (
    <>
      <Menu
        label={text.add}
        align="start"
        trigger={<IconButton label={text.add} size="sm" disabled={disabled}><Plus aria-hidden="true" /></IconButton>}
      >
        <MenuItem icon={<ImagePlus aria-hidden="true" />} disabled={off} onSelect={() => inputs.current.subject?.click()}>{text.addKinds.subject}</MenuItem>
        <MenuItem icon={<UserRound aria-hidden="true" />} disabled={off} onSelect={() => inputs.current.face?.click()}>{text.addKinds.face}</MenuItem>
        <MenuItem icon={<LogoMark />} disabled={off} onSelect={() => inputs.current.logo?.click()}>{text.addKinds.logo}</MenuItem>
        {references.restorable.filter((kind) => !has(kind)).map((kind) => (
          <MenuItem key={kind} icon={<RotateCcw aria-hidden="true" />} disabled={off} onSelect={() => references.restore(kind)}>{text.restoreKind(text.kinds[kind])}</MenuItem>
        ))}
        {children && <><MenuSeparator />{children}</>}
      </Menu>
      {(['subject', 'face', 'logo'] as const).map((kind) => (
        <input
          key={kind}
          ref={(node) => { inputs.current[kind] = node; }}
          type="file"
          hidden
          multiple={kind === 'subject'}
          accept="image/png,image/jpeg,image/webp"
          aria-label={text.addKinds[kind]}
          onChange={(event) => { references.add(kind, Array.from(event.target.files || [])); event.target.value = ''; }}
        />
      ))}
    </>
  );
}
