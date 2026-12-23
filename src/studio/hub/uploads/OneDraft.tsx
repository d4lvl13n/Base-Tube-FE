import React from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { Button, IconButton } from '../../ui';

const text = hubUploads.draft;

/** Without room for the list beside it: the way back to the drafts, and to the ones around this one. */
export function OneDraft({ title, items, current, onOpen, onClose, children }: { title: string; items: readonly WorkspaceDraft[]; current: WorkspaceDraft | null; onOpen: (draft: WorkspaceDraft) => void; onClose: () => void; children: React.ReactNode }) {
  const place = current ? items.findIndex(({ key }) => key === current.key) : -1;
  const previous = place > 0 ? items[place - 1] : undefined;
  const next = place >= 0 ? items[place + 1] : undefined;
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <nav aria-label={hubUploads.list.label} className="mb-5 flex items-center gap-1">
        <Button size="sm" variant="ghost" onClick={onClose} className="-ml-2.5 mr-auto"><ArrowLeft aria-hidden="true" />{text.back}</Button>
        {items.length > 1 && current && (
          <>
            <IconButton size="sm" label={text.previous} disabled={!previous} onClick={() => previous && onOpen(previous)}><ChevronLeft aria-hidden="true" /></IconButton>
            <IconButton size="sm" label={text.next} disabled={!next} onClick={() => next && onOpen(next)}><ChevronRight aria-hidden="true" /></IconButton>
          </>
        )}
      </nav>
      {children}
    </>
  );
}
