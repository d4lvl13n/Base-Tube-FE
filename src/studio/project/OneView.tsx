import React from 'react';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import { project as text } from '../copy/project';
import { Thumb } from '../ui';
import { editChange } from './edits';
import { Frame } from './Frame';
import { MakingStatus } from './parts';
import { useWorkspace } from './useWorkspace';
import { shapeOf, versionLabel } from './versions';

/** The thumbnail alone: with the part an audit speaks of, the version before while a key is held, and an edit while it runs. */
export function OneView({ holding }: { holding: boolean }) {
  const { current, parent, history, focusBox, work } = useWorkspace();
  if (!current) return null;
  const shown = holding && parent ? parent : current;
  const image = history.image(shown);
  const editing = work.operation.operations.find((operation) => !isStudioTerminal(operation.state) && work.editOf(operation)?.versionId === current.id);
  return (
    <Frame shape={shapeOf(current)}>
      <Thumb
        key={current.id}
        eager
        src={image.src}
        shape={shapeOf(shown)}
        fit="contain"
        alt={versionLabel(shown)}
        fresh={!holding && history.fresh.has(shown.id)}
        className="size-full rounded-xl"
      >
        {focusBox && !holding && (
          <span
            aria-hidden="true"
            className="absolute rounded-md outline outline-2 outline-white transition-[left,top,width,height] duration-200 ease-st-out"
            style={{
              left: `${focusBox[0] * 100}%`,
              top: `${focusBox[1] * 100}%`,
              width: `${focusBox[2] * 100}%`,
              height: `${focusBox[3] * 100}%`,
              boxShadow: '0 0 0 100vmax rgb(0 0 0 / 0.55)',
            }}
          />
        )}
        {holding && parent && <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-ui-xs font-medium text-white">{text.compare.before}</span>}
        {editing && !holding && (
          <span className="absolute inset-0 grid place-items-center bg-black/40 p-4">
            <span className="flex max-w-sm flex-col items-center gap-1.5 rounded-xl bg-st-overlay px-5 py-4 text-center shadow-st-float">
              <MakingStatus operation={editing} item={editing.items[0]} label={editing.items[0].action === 'overlay' ? text.making.text : text.making.editing} />
              <span className="line-clamp-2 text-ui-sm text-st-fg-2">{editChange(work.editOf(editing)!.request)}</span>
            </span>
          </span>
        )}
      </Thumb>
    </Frame>
  );
}
