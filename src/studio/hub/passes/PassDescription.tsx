import React, { useState } from 'react';
import RichTextDisplay from '../../../components/common/RichTextDisplay';
import type { Pass } from '../../../types/pass';
import { hubPasses } from '../../copy/hubPasses';
import { Button, Panel } from '../../ui';
import { EditDetails } from './EditDetails';
import { isPublished } from './passHelpers';

const words = hubPasses.details;

/** The words of the sale page. Those of a draft are written where the draft is finished. */
export function PassDescription({ pass }: { pass: Pass }) {
  const [editing, setEditing] = useState(false);
  const editable = isPublished(pass);
  const description = (pass.description || '').trim();
  if (!description && !editable) return null;
  return (
    <Panel title={words.title} actions={editable && <Button size="sm" onClick={() => setEditing(true)}>{words.edit}</Button>}>
      {description ? <RichTextDisplay content={description} className="prose-sm text-st-fg-2" /> : <p className="text-ui text-st-fg-2">{words.empty}</p>}
      {editable && <EditDetails open={editing} onClose={() => setEditing(false)} pass={pass} />}
    </Panel>
  );
}
