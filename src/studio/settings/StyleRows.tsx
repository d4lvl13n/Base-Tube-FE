import React from 'react';
import { Ban, Check, Lock, Pencil, Plus } from 'lucide-react';
import type { StudioProfile } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';
import { Badge, Button, cn, IconButton, Skeleton, Spinner } from '../ui';
import { StylePicture } from './StyleBoard';

const row = 'flex min-h-12 w-full min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 text-left text-ui transition-colors duration-150';
const picture = 'w-16 shrink-0';

export interface StyleRowsProps {
  styles: StudioProfile[];
  /** The one in use, when the page knows it. */
  usedId?: string | null;
  /** The row whose choice is being saved; `null` is "none". */
  saving?: string | null;
  disabled: boolean;
  onUse: (style: StudioProfile | null) => void;
  onOpen: (style: StudioProfile) => void;
  onCreate: () => void;
}

/** The channel styles beside a project: a click uses one, the pencil opens it. */
export function StyleRows({ styles, usedId, saving, disabled, onUse, onOpen, onCreate }: StyleRowsProps) {
  const mark = (id: string | null) => (saving === id ? <Spinner /> : usedId === id ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null);
  const pressed = (id: string | null) => (usedId === undefined ? undefined : usedId === id);
  return (
    <div className="space-y-2">
      <ul aria-label={text.list} className="-mx-1.5">
        {styles.map((style) => (
          <li key={style.id} className="flex items-center gap-0.5">
            {style.readOnly ? (
              <span className={cn(row, 'text-st-fg-2')}>
                <StylePicture style={style} className={cn(picture, 'opacity-50')} />
                <span className="min-w-0 flex-1 truncate">{style.name}</span>
                <Badge><Lock aria-hidden="true" />{text.readOnly}</Badge>
              </span>
            ) : (
              <>
                <button type="button" disabled={disabled} aria-label={text.use(style.name)} aria-pressed={pressed(style.id)} onClick={() => onUse(style)} className={cn(row, 'font-medium text-st-fg hover:bg-st-fill disabled:pointer-events-none')}>
                  <StylePicture style={style} className={picture} />
                  <span className="min-w-0 flex-1 truncate">{style.name}</span>
                  {mark(style.id)}
                </button>
                <IconButton size="sm" label={text.open(style.name)} data-style-id={style.id} disabled={disabled} onClick={() => onOpen(style)}><Pencil aria-hidden="true" /></IconButton>
              </>
            )}
          </li>
        ))}
        <li>
          <button type="button" disabled={disabled} aria-pressed={pressed(null)} onClick={() => onUse(null)} className={cn(row, 'text-st-fg-2 hover:bg-st-fill hover:text-st-fg disabled:pointer-events-none')}>
            <span className={cn(picture, 'grid aspect-video place-items-center rounded-md bg-st-fill')}><Ban aria-hidden="true" className="size-4" /></span>
            <span className="min-w-0 flex-1 truncate">{text.none}</span>
            {mark(null)}
          </button>
        </li>
      </ul>
      <Button size="sm" variant={styles.length ? 'ghost' : 'secondary'} data-style-id="new" disabled={disabled} onClick={onCreate}><Plus aria-hidden="true" />{text.create}</Button>
    </div>
  );
}

export const StyleRowsLoading = () => (
  <div role="status" aria-label={text.loading} className="space-y-3 py-1.5">
    {[0, 1].map((index) => <span key={index} className="flex items-center gap-3"><Skeleton className="aspect-video w-16" /><Skeleton className="h-3.5 w-28" /></span>)}
  </div>
);
