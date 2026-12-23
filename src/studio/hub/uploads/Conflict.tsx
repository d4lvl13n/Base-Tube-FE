import React from 'react';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { editorHtmlToPlainText } from '../../../utils/descriptionText';
import { hubUploads } from '../../copy/hubUploads';
import { Button } from '../../ui';

const text = hubUploads.conflict;
const fields = hubUploads.draft;

interface Version { title: string; description: string | null; tags: string[] | null }
const shown = ({ title, description, tags }: Version) => [
  { label: fields.title, value: title },
  { label: fields.description, value: editorHtmlToPlainText(description ?? '') },
  { label: fields.tags, value: (tags ?? []).join(', ') },
];

/** The draft changed in two places: the creator sees what differs and keeps one version. */
export function Conflict({ draft: { key, record, runtime }, workspace }: { draft: WorkspaceDraft; workspace: DraftWorkspaceApi }) {
  const other = runtime.conflict;
  const mine = shown(record.desired);
  const saved = other ? shown(other) : [];
  const differing = mine.map((field, index) => ({ ...field, other: saved[index]?.value })).filter((field) => other && field.value !== field.other);
  return (
    <section role="alert" aria-label={text.title} className="rounded-xl bg-st-warning/10 p-4 text-ui-sm">
      <h3 className="font-medium text-st-fg">{text.title}</h3>
      {!other && <p className="mt-1 text-st-fg-2">{text.unknown}</p>}
      {differing.map((field) => (
        <dl key={field.label} className="mt-3 grid gap-3 sm:grid-cols-2">
          {([[text.yours, field.value], [text.other, field.other]] as const).map(([side, value]) => (
            <div key={side} className="min-w-0">
              <dt className="flex gap-2 text-st-fg-2"><span className="font-medium text-st-fg">{field.label}</span>{side}</dt>
              <dd className="mt-1 line-clamp-4 whitespace-pre-line text-st-fg">{value || text.empty}</dd>
            </div>
          ))}
        </dl>
      ))}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void workspace.resolveConflict(key, 'reload')}>{text.useSaved}</Button>
        {other && <Button size="sm" onClick={() => void workspace.resolveConflict(key, 'keep')}>{text.keepMine}</Button>}
      </div>
    </section>
  );
}
