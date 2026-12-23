import React, { useEffect, useRef } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import type { StudioOperation, StudioOperationItem } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { Button, cn, IconButton, Spinner, Thumb } from '../ui';
import { useWorkspace } from './useWorkspace';
import { shapeOf, versionLabel } from './versions';

/** Room left beside the selected version, so the next one shows. */
const EDGE = 24;
const SIZE = { landscape: 'w-24', portrait: 'w-[1.9rem]' };

interface Making { operation: StudioOperation; item: StudioOperationItem }

/** Every version in the order of the board, with the ones being made in front. */
export function Filmstrip() {
  const { versions, ordered, current, comparing, view, toggleCompared, show, history, data, work, go, draft } = useWorkspace();
  const making: Making[] = work.operation.operations
    .filter((operation) => !isStudioTerminal(operation.state))
    .flatMap((operation) => operation.items
      .filter((item) => ['generate', 'edit', 'overlay'].includes(item.action) && item.state !== 'failed' && !versions.some((version) => version.operationItemId === item.id))
      .map((item) => ({ operation, item })));
  const list = useRef<HTMLUListElement>(null);
  const currentId = current?.id;
  useEffect(() => {
    // Only the strip moves, never the page.
    const strip = list.current;
    const item = strip?.querySelector('[aria-current="true"]')?.parentElement;
    if (!strip || !item) return;
    const start = item.offsetLeft - strip.offsetLeft - EDGE;
    const end = start + item.offsetWidth + EDGE * 2;
    if (start < strip.scrollLeft) strip.scrollLeft = start;
    else if (end > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = end - strip.clientWidth;
  }, [currentId]);
  if (versions.length + making.length < 2) return null;

  const choosing = view === 'compare';
  return (
    <div className="flex shrink-0 items-center gap-1">
      <ul ref={list} aria-label={text.versions} className="st-scroll-x flex min-w-0 flex-1 gap-2 px-1 py-1.5">
        {making.map(({ operation, item }) => {
          const source = work.editOf(operation)?.versionId;
          const from = versions.find((version) => version.id === source);
          return (
            <li key={item.id} id={operation.items[0].id === item.id ? `studio-operation-${operation.id}` : undefined} className="shrink-0">
              <button
                type="button"
                data-studio-focus=""
                aria-label={text.showProgress}
                onClick={() => go(from ? { version: from.id, view: null } : { view: 'all', version: null })}
                className={cn('st-skeleton relative grid h-[3.375rem] place-items-center overflow-hidden rounded-md', SIZE[from ? shapeOf(from) : draft.outputFormat])}
              >
                {from && <Thumb src={history.image(from).src} alt="" shape={shapeOf(from)} className="absolute inset-0 size-full rounded-md opacity-30" />}
                <Spinner className="relative size-4 text-st-fg" />
              </button>
            </li>
          );
        })}
        {ordered.map((version, index) => {
          const chosen = choosing ? comparing.versions.some((item) => item.id === version.id) : version.id === current?.id && view !== 'all';
          const kept = data.selectedVersionId === version.id;
          const label = text.position(versionLabel(version), index + 1, ordered.length);
          return (
            <li key={version.id} className="shrink-0">
              <button
                type="button"
                aria-label={kept ? `${label}. ${text.kept}` : label}
                aria-current={choosing ? undefined : chosen}
                aria-pressed={choosing ? chosen : undefined}
                disabled={choosing && current && shapeOf(version) !== shapeOf(current)}
                onClick={() => (choosing ? toggleCompared(version) : show(version))}
                className="group relative block rounded-md before:absolute before:-inset-y-1.5 before:-inset-x-1 before:content-[''] disabled:opacity-30"
              >
                <Thumb src={history.image(version).src} alt="" shape={shapeOf(version)} fresh={history.fresh.has(version.id)} className={cn('h-[3.375rem] rounded-md', SIZE[shapeOf(version)])} />
                <span aria-hidden="true" className={cn('absolute -inset-[3px] rounded-[0.5rem] transition-shadow duration-150', chosen ? 'ring-2 ring-st-fg' : 'group-hover:ring-2 group-hover:ring-st-line-strong')} />
                {kept && <span aria-hidden="true" className="absolute left-1 top-1 grid size-4 place-items-center rounded-full bg-st-fg text-st-shell"><Check className="size-2.5" strokeWidth={4} /></span>}
              </button>
            </li>
          );
        })}
        {history.olderFailed && <li className="flex items-center"><Button size="sm" variant="ghost" onClick={() => void history.loadOlder()}>{text.earlier}</Button></li>}
      </ul>
      {history.hasOlder && !history.olderFailed && (
        <IconButton label={text.earlier} loading={history.loadingOlder} onClick={() => void history.loadOlder()}><ChevronRight aria-hidden="true" /></IconButton>
      )}
    </div>
  );
}
