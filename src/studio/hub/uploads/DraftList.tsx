import React, { useState } from 'react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { common } from '../../copy/common';
import { hubUploads } from '../../copy/hubUploads';
import { Button } from '../../ui';
import { DraftRow } from './DraftRow';
import type { TechnicalState } from './draftStatus';
import { draftSummary } from './draftSummary';

interface DraftListProps {
  workspace: DraftWorkspaceApi;
  states: ReadonlyMap<string, TechnicalState>;
  openKey: string | undefined;
  onOpen: (draft: WorkspaceDraft) => void;
  onDelete: (draft: WorkspaceDraft) => void;
}

/** Every draft, the newest first, and the videos just published from here. */
export function DraftList({ workspace, states, openKey, onOpen, onDelete }: DraftListProps) {
  const [loading, setLoading] = useState(false);
  const more = async () => { setLoading(true); await workspace.loadMore(); setLoading(false); };
  return (
    <>
      <ul aria-label={hubUploads.list.label} className="-mx-2 space-y-0.5">
        {workspace.items.map((draft) => (
          <DraftRow
            key={draft.key}
            draft={draft}
            summary={draftSummary(draft, states.get(draft.key)!, workspace.readiness(draft.key).ready)}
            imageUrl={workspace.thumbnailPreviewUrl(draft.key) ?? workspace.preview(draft.key)?.thumbnail?.url ?? null}
            current={draft.key === openKey}
            onOpen={() => onOpen(draft)}
            onDelete={() => onDelete(draft)}
          />
        ))}
      </ul>
      {workspace.hasMore && <Button size="sm" loading={loading} onClick={() => void more()} className="mt-3">{common.showMore}</Button>}
    </>
  );
}
