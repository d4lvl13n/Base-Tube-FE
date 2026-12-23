import React from 'react';
import { counts, type Design, type Layout, type Template } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { common } from '../copy/common';
import { Button, cn, LoadError } from '../ui';
import { frames, H, W } from './geometry';
import type { Composition } from './useComposition';

/** A layout in small, drawn from the same places as the canvas. */
export function LayoutGlyph({ layout, division = 48, className }: { layout: Layout; division?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className={cn('aspect-video w-full rounded bg-st-fill', className)}>
      {frames({ layout, division }).map(({ shape }, index) => (
        <polygon key={index} points={shape.map((point) => point.join(',')).join(' ')} strokeWidth={layout === 'single' ? 0 : 36} className={cn('stroke-st-overlay', index % 2 ? 'fill-st-fg-2' : 'fill-st-fg-3')} />
      ))}
    </svg>
  );
}

const choice = 'flex flex-col gap-1.5 rounded-lg p-1.5 text-center text-ui-xs text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg aria-checked:bg-st-fill-active aria-checked:text-st-fg';

/** How the images share the thumbnail, or a whole design saved before. */
export function LayoutPicker({ composition, onDone }: { composition: Composition; onDone: () => void }) {
  const { draft, patch, templates, startFrom, untouched, busy, reread, reading, readError } = composition;
  const start = (template: Template | null) => { startFrom(template); onDone(); };
  const templatesFailed = reading === 'failed' || templates.state === 'failed';
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={compose.tools.layout} className="grid grid-cols-3 gap-1">
        {(Object.keys(counts) as Layout[]).map((layout) => (
          <button key={layout} type="button" role="radio" aria-checked={draft.layout === layout} onClick={() => patch({ layout } as Partial<Design>)} className={choice}>
            <LayoutGlyph layout={layout} />
            {compose.layouts[layout]}
          </button>
        ))}
      </div>
      {templates.items.length > 0 && (
        <section aria-label={compose.templates}>
          <h3 className="mb-1.5 text-ui-xs text-st-fg-3">{compose.templates}</h3>
          <ul className="space-y-0.5">
            {templates.items.map((template) => (
              <li key={template.templateId}>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  aria-current={composition.template === template.templateId || undefined}
                  onClick={() => start(template)}
                  className="flex min-h-10 w-full items-center gap-3 rounded-lg px-1.5 py-1 text-left text-ui-sm text-st-fg transition-colors duration-150 hover:bg-st-fill-hover disabled:opacity-45 aria-[current=true]:bg-st-fill-active"
                >
                  <LayoutGlyph layout={template.design.layout} division={template.design.division} className="w-12 shrink-0" />
                  <span className="min-w-0 truncate">{template.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {templates.next && <Button size="sm" variant="ghost" loading={templates.state === 'loading'} onClick={() => void templates.load(templates.next!)}>{common.showMore}</Button>}
        </section>
      )}
      {templatesFailed && <LoadError onRetry={reread}>{readError || templates.error || compose.templatesFailed}</LoadError>}
      {!untouched && <Button block size="sm" disabled={Boolean(busy)} onClick={() => start(null)}>{compose.startOver}</Button>}
    </div>
  );
}
