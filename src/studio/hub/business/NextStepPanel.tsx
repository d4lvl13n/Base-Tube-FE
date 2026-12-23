import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import { ButtonLink, CopyField, EmptyState, Notice, Panel } from '../../ui';
import type { NextStep as Step } from './businessFormat';

const words = hubBusiness.next;
const CREATE = '/creator-hub/create-content-pass';

/** No pass exists: everything on a business page starts with one. */
export const NoPass = () => (
  <EmptyState title={words.noPass} action={<ButtonLink to={CREATE} variant="primary">{words.createPass}</ButtonLink>} />
);

/** What a creator without sales can do now. `search` keeps the channel and the period. */
export function NextStep({ step, search }: { step: Step; search: string }) {
  if (step.kind === 'no_pass') return <NoPass />;
  if (step.kind === 'draft') {
    const failed = step.status === 'publish_failed';
    return (
      <Notice
        tone={failed ? 'warning' : 'info'}
        title={(failed ? words.publishFailed : words.draft)(step.title || hubBusiness.untitledPass)}
        action={<ButtonLink size="sm" to={`${CREATE}?draft=${encodeURIComponent(step.passId)}`}>{words.finish}</ButtonLink>}
      />
    );
  }
  if (step.kind === 'not_selling') {
    return <Notice tone="warning" title={words.notSelling} action={<ButtonLink size="sm" to={`/creator-hub/business/passes${search}`}>{words.seePasses}</ButtonLink>} />;
  }
  return (
    <Panel title={words.share(step.title || hubBusiness.untitledPass)}>
      <div className="flex flex-wrap items-end gap-3">
        <CopyField label={words.link} value={step.publicUrl} className="min-w-0 flex-1 basis-64" />
        <ButtonLink to={`/creator-hub/business/sources${search}#tag-links`}>{words.tagLinks}</ButtonLink>
      </div>
    </Panel>
  );
}
