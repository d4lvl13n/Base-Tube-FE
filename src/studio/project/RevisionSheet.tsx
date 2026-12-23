import React, { useState } from 'react';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { Labelled } from '../brief/StyleFields';
import { Button, Field, Segmented, Sheet, Textarea, Thumb } from '../ui';
import { firstIdea, IDEAS, type Idea, sceneFor, withIdea } from './revision';
import { useWorkspace } from './useWorkspace';

/** After a refusal: another idea for the same video. Nothing is sent, and nothing changes until it is used. */
export function RevisionSheet({ issueId, onClose }: { issueId: string; onClose: () => void }) {
  const { draft, data, project, setRevisedId, go } = useWorkspace();
  const [idea, setIdea] = useState<Idea>(() => firstIdea(draft));
  const [written, setWritten] = useState<Partial<Record<Idea, string>>>({});
  const [images, setImages] = useState<'remove' | 'keep' | null>(null);
  const scene = written[idea] ?? sceneFor(draft, idea);

  const inherited = data.currentRevision.profileSnapshot?.settings;
  const roles = (['faceAssetId', 'logoAssetId', 'styleAssetId'] as const).map((key) => (draft.overrides[key] === undefined ? inherited?.[key] : draft.overrides[key]));
  const ids = Array.from(new Set([...draft.subjectAssetIds, ...roles].filter((id): id is string => Boolean(id))));
  const { queries } = useStudioAssets(ids);
  const changed = scene.trim() !== draft.visualDirection.trim() || images === 'remove';
  const ready = changed && scene.trim() && (!ids.length || images);

  const apply = () => {
    project.setDraft(withIdea(draft, scene, images === 'remove'));
    setRevisedId(issueId);
    go({ tab: 'video' });
    onClose();
  };
  return (
    <Sheet
      open
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={text.revise.title}
      footer={<>
        <Button onClick={onClose}>{common.cancel}</Button>
        <Button variant="solid" disabled={!ready || project.saving} onClick={apply}>{text.revise.apply}</Button>
      </>}
    >
      <div className="space-y-5">
        <Labelled label={text.revise.ideas}>
          <Segmented block label={text.revise.ideas} value={idea} onChange={setIdea} options={IDEAS.map((value) => ({ value, label: text.revise.names[value] }))} />
        </Labelled>
        <Field label={text.revise.direction}>
          <Textarea rows={6} maxLength={3000} maxHeight={320} value={scene} onChange={(event) => setWritten({ ...written, [idea]: event.target.value })} />
        </Field>
        {ids.length > 0 && (
          <Labelled label={text.revise.references}>
            <ul className="mb-3 flex flex-wrap gap-2">
              {queries.map(({ data: asset }, index) => <li key={ids[index]}><Thumb src={asset?.url} alt={text.revise.reference(index + 1)} fit="contain" className="w-28" /></li>)}
            </ul>
            <Segmented block label={text.revise.references} value={images ?? ''} onChange={(value) => setImages(value as 'remove' | 'keep')} options={(['remove', 'keep'] as const).map((value) => ({ value, label: text.revise[value] }))} />
          </Labelled>
        )}
      </div>
    </Sheet>
  );
}
