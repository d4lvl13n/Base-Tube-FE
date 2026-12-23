import React, { useEffect, useRef, useState } from 'react';
import { DRAFT_DESCRIPTION_MAX, DRAFT_TITLE_MAX, validateDraftFields, type DraftFieldProblem } from '@basetube/api';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hasEditorContent } from '../../../utils/descriptionText';
import { hubAssist } from '../../copy/hubAssist';
import { fieldProblems, hubUploads } from '../../copy/hubUploads';
import { Button, Field, Input, RichTextField } from '../../ui';

const text = hubUploads.draft;

/** A counter is worth reading only near its end. */
const counter = (length: number, max: number) => (length > max * 0.9 ? text.count(length, max) : undefined);
const toTags = (typed: string) => {
  const tags = typed.split(',').map((tag) => tag.trim()).filter(Boolean);
  return tags.length ? tags : null;
};

/** The words of a video. Saved while they are typed, and at once when a field is left. */
export function DraftFields({ draft: { key, record: { desired } }, workspace, onWrite }: { draft: WorkspaceDraft; workspace: DraftWorkspaceApi; onWrite: () => void }) {
  const problems = validateDraftFields(desired);
  const problem = (...codes: DraftFieldProblem[]) => problems.filter((code) => codes.includes(code)).map((code) => fieldProblems[code]).join(' ') || undefined;
  const save = () => workspace.commit(key);
  return (
    <div className="space-y-5">
      <Field label={text.title} aside={counter(desired.title.length, DRAFT_TITLE_MAX)} error={problem('TITLE_REQUIRED', 'TITLE_TOO_LONG')}>
        <Input value={desired.title} onChange={({ target }) => workspace.edit(key, { title: target.value })} onBlur={save} />
      </Field>
      {/* The editor does not say when it is left: its container does. */}
      <div onBlur={({ currentTarget, relatedTarget }) => { if (!currentTarget.contains(relatedTarget)) save(); }}>
        <RichTextField
          label={text.description}
          value={desired.description ?? ''}
          placeholder={text.descriptionPlaceholder}
          aside={counter(desired.description?.length ?? 0, DRAFT_DESCRIPTION_MAX)}
          action={<Button size="sm" onClick={onWrite}>{hubAssist.write.open}</Button>}
          error={problem('DESCRIPTION_TOO_LONG')}
          onChange={(html) => workspace.edit(key, { description: hasEditorContent(html) ? html : null })}
        />
      </div>
      <Tags tags={desired.tags} error={problem('TOO_MANY_TAGS', 'TAG_TOO_LONG')} onChange={(tags) => workspace.edit(key, { tags })} onLeave={save} />
    </div>
  );
}

/** Typed as one text. It follows the draft, except while the creator is typing: a comma would be lost. */
function Tags({ tags, error, onChange, onLeave }: { tags: string[] | null; error?: string; onChange: (tags: string[] | null) => void; onLeave: () => void }) {
  const written = (tags ?? []).join(', ');
  const [typed, setTyped] = useState(written);
  const typing = useRef(false);
  useEffect(() => { if (!typing.current) setTyped(written); }, [written]);
  return (
    <Field label={text.tags} error={error}>
      <Input
        value={typed}
        placeholder={text.tagsPlaceholder}
        onFocus={() => { typing.current = true; }}
        onChange={({ target }) => { setTyped(target.value); onChange(toTags(target.value)); }}
        onBlur={() => { typing.current = false; onLeave(); }}
      />
    </Field>
  );
}
