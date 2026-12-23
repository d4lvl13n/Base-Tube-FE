import React, { useEffect, useState } from 'react';
import { studioSourceLabels } from '../../utils/studioLabels';
import { languageName } from '../brief/useBrief';
import { brief as briefText } from '../copy/brief';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { Button, Field, Input, Sheet, Textarea } from '../ui';
import type { Details } from './useMaterial';
import { useWorkspace } from './useWorkspace';

/** Details written for the creator, read and changed before they replace theirs. */
export function SuggestionSheet() {
  const { material, run, work, error } = useWorkspace();
  const { proposal } = material;
  const [details, setDetails] = useState<Details | null>(null);
  const [saving, setSaving] = useState(false);
  const { suggested } = material;
  useEffect(() => { if (proposal) setDetails(suggested(proposal.artifact)); /* once per proposal */ }, [proposal]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!proposal || !details) return null;
  const { contentsRead, limitations } = proposal.artifact.sourceAvailability;
  const language = proposal.artifact.kind === 'brief_proposal' && proposal.artifact.language;
  const change = (patch: Partial<Details>) => setDetails({ ...details, ...patch });
  const apply = () => run(async () => {
    setSaving(true);
    try {
      await material.use(proposal.operationId, details);
      work.operation.forget(proposal.operationId);
      material.closeProposal();
    } finally { setSaving(false); }
  });
  return (
    <Sheet
      open
      locked={saving}
      onOpenChange={(open) => { if (!open) material.closeProposal(); }}
      title={text.suggestion.title[proposal.artifact.kind]}
      description={contentsRead.length && !limitations.length ? text.suggestion.readFrom(studioSourceLabels(contentsRead)) : undefined}
      footer={<>
        <Button disabled={saving} onClick={material.closeProposal}>{common.cancel}</Button>
        <Button variant="solid" loading={saving} onClick={() => void apply()}>{text.suggestion.apply}</Button>
      </>}
    >
      <div className="space-y-5">
        {language && <p className="text-ui-sm text-st-fg-2">{text.suggestion.language(languageName(language))}</p>}
        {limitations.map((limit) => <p key={limit} className="text-ui-sm text-st-fg-2">{limit}</p>)}
        <Field label={text.video.title}><Input maxLength={500} value={details.videoTitle} onChange={(event) => change({ videoTitle: event.target.value })} /></Field>
        <Field label={briefText.description}><Textarea rows={4} maxLength={3000} maxHeight={260} value={details.summary} onChange={(event) => change({ summary: event.target.value })} /></Field>
        <Field label={briefText.hook}><Textarea rows={1} maxLength={1000} value={details.creatorHook} onChange={(event) => change({ creatorHook: event.target.value })} /></Field>
        <Field label={briefText.scene}><Textarea rows={2} maxLength={3000} maxHeight={260} value={details.visualDirection} onChange={(event) => change({ visualDirection: event.target.value })} /></Field>
        {error && <p role="alert" className="text-ui-sm text-st-danger-fg">{error.message}</p>}
      </div>
    </Sheet>
  );
}
