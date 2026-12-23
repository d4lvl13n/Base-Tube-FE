import React, { useState } from 'react';
import type { StudioVersion } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { Button, cn, Segmented, Thumb } from '../ui';
import { Frame } from './Frame';
import { useWorkspace } from './useWorkspace';
import { VersionTitle } from './VersionTitle';
import { shapeOf } from './versions';

/** An edit over the image it came from, or up to three thumbnails side by side. */
export function CompareView() {
  const { comparing: { versions, pair } } = useWorkspace();
  if (versions.length < 2) return <p className="grid flex-1 place-items-center p-10 text-ui text-st-fg-2">{text.compare.alone}</p>;
  return pair ? <BeforeAfter before={versions[0]} after={versions[1]} /> : <SideBySide versions={versions} />;
}

function KeepButton({ version, children }: { version: StudioVersion; children: string }) {
  const { data, keep } = useWorkspace();
  const kept = data.selectedVersionId === version.id;
  return <Button size="sm" disabled={kept} onClick={() => void keep(version)}>{kept ? text.kept : children}</Button>;
}

function BeforeAfter({ before, after }: { before: StudioVersion; after: StudioVersion }) {
  const { history, work } = useWorkspace();
  const [reveal, setReveal] = useState(50);
  const shape = shapeOf(after);
  const preserve = work.operation.operations.map((operation) => ({ operation, edit: work.editOf(operation) }))
    .find(({ operation }) => operation.items[0]?.id === after.operationItemId)?.edit?.request.preserve;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Frame shape={shape}>
        <Thumb eager src={history.image(after).src} alt={text.compare.after} shape={shape} fit="contain" className="absolute inset-0 size-full rounded-xl" />
        <div aria-hidden="true" className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}>
          <Thumb eager src={history.image(before).src} alt="" shape={shape} fit="contain" className="size-full rounded-xl" />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={reveal}
          aria-label={text.compare.slider}
          aria-valuetext={`${100 - reveal}%`}
          onChange={(event) => setReveal(Number(event.target.value))}
          className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0"
        />
        <span aria-hidden="true" className={cn('pointer-events-none absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 text-ui-xs font-medium text-white transition-opacity duration-150', reveal < 12 && 'opacity-0')}>{text.compare.before}</span>
        <span aria-hidden="true" className={cn('pointer-events-none absolute right-3 top-3 rounded-md bg-black/70 px-2 py-1 text-ui-xs font-medium text-white transition-opacity duration-150', reveal > 88 && 'opacity-0')}>{text.compare.after}</span>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white peer-focus-visible:[&>span]:outline peer-focus-visible:[&>span]:outline-[3px] peer-focus-visible:[&>span]:outline-offset-2 peer-focus-visible:[&>span]:outline-st-focus" style={{ left: `${reveal}%` }}>
          <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-st-shell shadow-st-raised">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4 2.5 8 6 12M10 4l3.5 4L10 12" /></svg>
          </span>
        </span>
      </Frame>
      {preserve && preserve.length > 0 && <p className="text-center text-ui-sm text-st-fg-2">{text.compare.look(preserve.map((part) => text.compare.parts[part]))}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        <KeepButton version={before}>{text.compare.keepBefore}</KeepButton>
        <KeepButton version={after}>{text.compare.keepAfter}</KeepButton>
      </div>
    </div>
  );
}

function SideBySide({ versions }: { versions: StudioVersion[] }) {
  const { history, go, nameOf, titleOf } = useWorkspace();
  const [size, setSize] = useState<'large' | 'phone'>('large');
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center gap-6 lg:overflow-y-auto">
      <ul className={cn('grid gap-4', size === 'phone' ? 'justify-center sm:grid-flow-col' : versions.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {versions.map((version) => (
          <li key={version.id} className={cn('space-y-2.5', size === 'phone' && 'w-40')}>
            <button type="button" aria-label={text.compare.open(nameOf(version))} onClick={() => go({ version: version.id, view: null })} className="block w-full rounded-lg">
              <Thumb eager src={history.image(version).src} alt="" shape={shapeOf(version)} />
            </button>
            {size === 'large' ? <VersionTitle version={version} /> : <p className="line-clamp-2 text-ui-sm text-st-fg">{titleOf(version)}</p>}
            <div className="flex justify-center"><KeepButton version={version}>{text.keep}</KeepButton></div>
          </li>
        ))}
      </ul>
      <div className="flex justify-center">
        <Segmented label={text.compare.size} size="sm" value={size} onChange={setSize} options={(['large', 'phone'] as const).map((value) => ({ value, label: text.compare.sizes[value] }))} />
      </div>
    </div>
  );
}
