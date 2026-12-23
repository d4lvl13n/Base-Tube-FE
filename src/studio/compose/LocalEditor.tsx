import React, { useState } from 'react';
import type { ThumbnailEditing } from '../../types/thumbnail';
import { cn } from '../../lib/utils';
import { editor as words } from '../copy/editor';
import { Button } from '../ui/Button';
import { Field, fieldClass, Input, Textarea } from '../ui/Field';
import { Price } from '../ui/Price';
import { ColorField } from './ColorField';
import { EDIT_PARTS, type EditPart } from './editInstructions';
import { percent, Slider } from './Slider';
import { type LocalEdits, useLocalEdits } from './useLocalEdits';

const text = words.local;
const ZONES = ['bottom', 'top', 'left', 'right', 'center'] as const;
const FONTS = ['DejaVu Sans', 'DejaVu Serif', 'DejaVu Sans Mono'] as const;

/** The system's own menu: this page also opens in places where ours has no frame. */
const NativeSelect = ({ className, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(fieldClass, 'h-9 coarse:h-11', className)} {...rest} />
);

/** Changes an image of the video upload page. Every edit is kept, and Undo is free. */
export function LocalEditor({ price, ...edits }: LocalEdits & { price?: number }) {
  const { disabled } = edits;
  const { versions, index, select, layer, setLayer, instruction, setInstruction, words: typed, setWords, busy, error, edit, applyLayer } = useLocalEdits(edits);
  const [part, setPart] = useState<EditPart>('custom');
  const stopped = busy || disabled;
  const plan = (next: Partial<ThumbnailEditing['textPlan']>) => layer && setLayer({ ...layer, textPlan: { ...layer.textPlan, ...next } });
  const style = (next: Partial<ThumbnailEditing['textStyle']>) => layer && setLayer({ ...layer, textStyle: { ...layer.textStyle, ...next } });
  const { parent } = versions[index];

  return (
    <div className="mt-4 space-y-6 rounded-xl bg-st-fill p-4 text-st-fg">
      <fieldset disabled={stopped} className="min-w-0 space-y-3">
        <legend className="sr-only">{words.words}</legend>
        <Field label={words.words}>
          <Input value={layer ? layer.textPlan.headline : typed} maxLength={90} placeholder={words.wordsPlaceholder} onChange={({ target }) => (layer ? plan({ headline: target.value }) : setWords(target.value))} />
        </Field>
        {layer && (
          <>
            <Field label={text.subheading}>
              <Input value={layer.textPlan.subhead || ''} maxLength={120} onChange={({ target }) => plan({ subhead: target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={text.position}>
                <NativeSelect value={layer.textPlan.zone} onChange={({ target }) => plan({ zone: target.value as (typeof ZONES)[number] })}>
                  {ZONES.map((zone) => <option key={zone} value={zone}>{text.positions[zone]}</option>)}
                </NativeSelect>
              </Field>
              <Field label={text.font}>
                <NativeSelect value={layer.textStyle.font} onChange={({ target }) => style({ font: target.value as (typeof FONTS)[number] })}>
                  {FONTS.map((font) => <option key={font}>{font}</option>)}
                </NativeSelect>
              </Field>
            </div>
            <div>
              <Slider label={text.size} value={layer.textStyle.fontScale} min={0.4} max={1} step={0.05} format={percent} onChange={(fontScale) => style({ fontScale })} />
              <ColorField label={text.color} value={layer.textStyle.color} onChange={(color) => style({ color })} />
              <label className="flex h-8 cursor-pointer items-center justify-between text-ui-sm text-st-fg-2 coarse:h-11">
                {text.outline}
                <input type="checkbox" checked={layer.textStyle.stroke} onChange={({ target }) => style({ stroke: target.checked })} className="size-4 accent-st-fg coarse:size-5" />
              </label>
            </div>
          </>
        )}
        <div className="grid grid-cols-2 gap-2">
          {layer
            ? <Button onClick={() => void applyLayer()}>{text.applyAdjustments}</Button>
            : <Button disabled={!typed.trim()} onClick={() => void edit('headline', typed)}><span>{words.updateText}<Price credits={price} /></span></Button>}
          <Button onClick={() => void (layer ? applyLayer(true) : edit('headline', '', true))}><span>{words.removeText}{!layer && <Price credits={price} />}</span></Button>
        </div>
        {!layer && <p className="text-ui-xs text-st-fg-2">{text.usesAi}</p>}
      </fieldset>

      <fieldset disabled={stopped} className="min-w-0 space-y-3">
        <legend className="sr-only">{words.change}</legend>
        <Field label={text.target}>
          <NativeSelect value={part} onChange={({ target }) => setPart(target.value as EditPart)}>
            {EDIT_PARTS.map((value) => <option key={value} value={value}>{words.parts[value]}</option>)}
          </NativeSelect>
        </Field>
        <Field label={text.instruction}>
          <Textarea rows={2} value={instruction} maxLength={1200} placeholder={text.instructionPlaceholder} onChange={({ target }) => setInstruction(target.value)} />
        </Field>
        {error && <p role="alert" className="text-ui-sm text-st-danger-fg">{error}</p>}
        <Button variant="solid" block disabled={!instruction.trim()} onClick={() => void edit(part, instruction)}>
          <span>{busy ? text.editing : words.apply}{!busy && <Price credits={price} />}</span>
        </Button>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        {versions.length > 1 && (
          <NativeSelect aria-label={words.version} disabled={stopped} value={index} onChange={({ target }) => select(Number(target.value))} className="w-auto min-w-28 flex-1">
            {versions.map((_, number) => <option key={number} value={number}>{number === 0 ? words.original : text.editNumber(number)}</option>)}
          </NativeSelect>
        )}
        <Button disabled={stopped || parent === undefined} onClick={() => parent !== undefined && select(parent)}>{words.undo}</Button>
        <Button disabled={stopped || index === 0} onClick={() => select(0)}>{words.reset}</Button>
      </div>
    </div>
  );
}
