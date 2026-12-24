import React from 'react';
import { Link } from 'react-router-dom';
import { type ControlledThumbnailEditor, PreciseThumbnailEditor, type ThumbnailEditAction } from '../../components/common/PreciseThumbnailEditor';
import type { StudioVersion } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { Tip } from '../tips/Tip';
import { buttonClass, Price } from '../ui';
import { useViewport } from '../useViewport';
import { editLimits, editRole } from './edits';
import { ImageChecks } from './ImageChecks';
import { PanelBody } from './panel';
import { FailedWork, Paid } from './parts';
import { useWorkspace } from './useWorkspace';
import { headlineOf, shapeOf } from './versions';

/** Changing the thumbnail on screen: anything in the image, or its text. */
export function EditTab() {
  const { target: current, versions, work, project, checking, fixes, view } = useWorkspace();
  const wide = useViewport() === 'wide';
  if (!current) return <PanelBody><p className="py-10 text-center text-ui text-st-fg-2">{versions.length ? text.edit.choose : text.edit.none}</p></PanelBody>;
  const editor: ControlledThumbnailEditor = {
    version: { id: current.id, imageUrl: '', editing: current.editing ?? undefined, parentVersionId: current.parentVersionId },
    onRequestEdit: (_, instruction, target, words, preserve) => work.edit(current, instruction, target, words, preserve),
    onRequestOverlay: (source, words) => work.overlay(String(source.id), words),
    pending: work.operation.busy || Boolean(project.saveError),
    editCredits: work.editCredits,
    startWith: fixes,
    renderAction: (action) => <EditAction version={current} action={action} />,
  };
  return (
    <PanelBody>
      <FailedWork actions={['edit', 'overlay']} />
      <ImageChecks version={current} checking={checking} />
      {/* By hand, on top of the image: it costs nothing, so this way comes first. Compose makes 16:9 only. */}
      {shapeOf(current) === 'landscape' && (
        <Tip id="byHand" when={view === 'one' && current.kind !== 'composition'} side={wide ? 'left' : 'bottom'} untilUsed>
          <Link to={`/ai-thumbnails/projects/compose?version=${current.id}`} className={buttonClass({ variant: 'secondary', block: true })}>{current.kind === 'composition' ? text.edit.compose : text.edit.addByHand}<Price credits={0} sayFree /></Link>
        </Tip>
      )}
      <PreciseThumbnailEditor controlled={{ ...editor, panel: 'change' }} />
      <div className="border-t border-st-line pt-5"><PreciseThumbnailEditor controlled={{ ...editor, panel: 'text' }} /></div>
    </PanelBody>
  );
}

/** While one change of this image is made, its button turns and the others wait. */
function EditAction({ version, action }: { version: StudioVersion; action: ThumbnailEditAction }) {
  const { work, data } = useWorkspace();
  const editing = work.editing(version.id);
  const limits = action.role !== 'change' ? '' : editLimits(data.currentRevision.brief, headlineOf(version), { kind: action.target, text: action.text, preserve: action.preserve });
  return (
    <Paid
      action={work.keys.ofEditor(version.id, action)}
      label={action.label}
      credits={action.kind === 'overlay' ? 0 : work.editCredits}
      secondary={action.secondary}
      disabled={action.disabled || Boolean(editing)}
      running={editing && editRole(editing) === action.role ? text.running.edit : null}
      buttonClassName="w-full"
      onRun={action.run}
    >
      {limits && <p className="text-ui-sm text-st-fg-2">{limits}</p>}
    </Paid>
  );
}
