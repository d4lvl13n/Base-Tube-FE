import React from 'react';
import { ArrowDownLeft, ArrowDownRight, ArrowLeftRight, ArrowUpLeft, ArrowUpRight, ImageUp, Trash2 } from 'lucide-react';
import { photo as freshPhoto, type Design, type Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { Button, Field, IconButton, Input, Segmented, Select, Switch } from '../ui';
import { ColorField } from './ColorField';
import { hasSplit, ROWS } from './geometry';
import { isSlot, LIMITS, visibleSlots, swapped, type Target } from './model';
import { percent, Slider } from './Slider';
import type { Composition } from './useComposition';

interface ControlsProps {
  composition: Composition;
  onPick: (target: Target) => void;
  textField: React.RefObject<HTMLInputElement>;
}

/** The controls of the selected layer. */
export function LayerControls({ composition, onPick, textField }: ControlsProps) {
  const { design, selected } = composition;
  if (isSlot(selected)) return design[selected]?.assetId ? <ImageControls key={selected} slot={selected} composition={composition} onPick={onPick} /> : null;
  if (selected === 'text') return <TextControls composition={composition} textField={textField} />;
  if (selected === 'logo') return design.logo ? <LogoControls composition={composition} onPick={onPick} /> : null;
  return <DividerControls composition={composition} />;
}

const row = 'flex items-center gap-1.5';

function ImageControls({ slot, composition, onPick }: { slot: Slot; composition: Composition; onPick: (target: Target) => void }) {
  const { design, change, complete } = composition;
  const image = design[slot]!;
  const set = (part: Partial<Design['a']>) => change((was) => ({ ...was, [slot]: { ...was[slot]!, ...part } }), `${slot}:${Object.keys(part)[0]}`);
  const plain = freshPhoto(image.assetId);
  const framed = JSON.stringify({ ...plain, ...image }) !== JSON.stringify(plain);
  return (
    <div className="space-y-3">
      <div className={row}>
        <Button size="sm" onClick={() => onPick(slot)}><ImageUp aria-hidden="true" />{compose.replace}</Button>
        {visibleSlots(design).length === 2 && complete && <Button size="sm" onClick={() => change(swapped)}><ArrowLeftRight aria-hidden="true" />{compose.swap}</Button>}
        <IconButton size="sm" label={compose.removeImage} className="ml-auto" onClick={() => change((was) => ({ ...was, [slot]: freshPhoto('') }))}><Trash2 aria-hidden="true" /></IconButton>
      </div>
      <div className="space-y-0.5">
        <Slider label={compose.zoom} min={1} max={4} step={0.05} value={image.zoom} format={percent} onChange={(zoom) => set({ zoom })} />
        <Slider label={compose.horizontal} min={0} max={100} value={image.x} onChange={(x) => set({ x })} />
        <Slider label={compose.vertical} min={0} max={100} value={image.y} onChange={(y) => set({ y })} />
        <Slider label={compose.light} min={0.5} max={1.5} step={0.05} value={image.brightness} format={percent} onChange={(brightness) => set({ brightness })} />
        <Slider label={compose.colorfulness} min={0} max={2} step={0.05} value={image.saturation} format={percent} onChange={(saturation) => set({ saturation })} />
      </div>
      {framed && <Button size="sm" variant="ghost" className="-ml-2.5" onClick={() => change((was) => ({ ...was, [slot]: plain }))}>{compose.resetImage}</Button>}
    </div>
  );
}

function TextControls({ composition, textField }: { composition: Composition; textField: React.RefObject<HTMLInputElement> }) {
  const { draft, change, patch, fonts } = composition;
  const { title } = draft;
  const set = (part: Partial<Design['title']>) => change((was) => ({ ...was, title: { ...was.title, ...part } }), `text:${Object.keys(part)[0]}`);
  return (
    <div className="space-y-4">
      <Field label={compose.words}>
        <Input ref={textField} maxLength={LIMITS.text} value={title.text} onChange={(event) => set({ text: event.target.value })} />
      </Field>
      <Field label={compose.badge} info={compose.badgeInfo}>
        <Input maxLength={LIMITS.badge} value={title.badge} onChange={(event) => set({ badge: event.target.value })} />
      </Field>
      {(title.text || title.badge) && (
        <>
          <Segmented block label={compose.position} value={title.place || title.badgePlace ? '' : title.position} options={Object.keys(ROWS).map((value) => ({ value, label: compose.rows[value as keyof typeof ROWS] }))} onChange={(position) => set({ position, place: undefined, badgePlace: undefined })} />
          <Select aria-label={compose.font} value={title.font} onChange={(event) => set({ font: event.target.value })}>
            {!fonts.includes(title.font) && <option disabled value={title.font}>{compose.fontMissing(compose.fonts[title.font] ?? title.font)}</option>}
            {fonts.map((font) => <option key={font} value={font}>{compose.fonts[font] ?? font}</option>)}
          </Select>
          <div className="space-y-0.5">
            <Slider label={compose.size} min={40} max={210} value={title.size} onChange={(size) => set({ size })} />
            <ColorField label={compose.textColor} value={title.color} onChange={(color) => set({ color })} />
            <ColorField label={compose.outline} value={title.outline} onChange={(outline) => set({ outline })} />
            {title.badge && <ColorField label={compose.accent} info={compose.accentInfo} value={draft.accent} onChange={(accent) => patch({ accent }, 'accent')} />}
            <Switch className="min-h-8 [&_label]:font-normal [&_label]:text-st-fg-2" label={compose.raised} checked={title.depth} onChange={(depth) => set({ depth })} />
          </div>
        </>
      )}
    </div>
  );
}

const cornerIcons = { 'top-left': <ArrowUpLeft />, 'top-right': <ArrowUpRight />, 'bottom-left': <ArrowDownLeft />, 'bottom-right': <ArrowDownRight /> };

function LogoControls({ composition, onPick }: { composition: Composition; onPick: (target: Target) => void }) {
  const { design, change, patch } = composition;
  const logo = design.logo!;
  const set = (part: Partial<NonNullable<Design['logo']>>) => change((was) => (was.logo ? { ...was, logo: { ...was.logo, ...part } } : was), `logo:${Object.keys(part)[0]}`);
  return (
    <div className="space-y-3">
      <div className={row}>
        <Button size="sm" onClick={() => onPick('logo')}><ImageUp aria-hidden="true" />{compose.replace}</Button>
        <IconButton size="sm" label={compose.removeLogo} className="ml-auto" onClick={() => patch({ logo: null })}><Trash2 aria-hidden="true" /></IconButton>
      </div>
      <Segmented block label={compose.position} value={logo.position} options={Object.entries(cornerIcons).map(([value, label]) => ({ value, label: <span className="grid place-items-center [&_svg]:size-4">{label}</span>, 'aria-label': compose.corners[value] }))} onChange={(position) => set({ position })} />
      <Slider label={compose.size} min={50} max={350} value={logo.width} onChange={(width) => set({ width })} />
    </div>
  );
}

function DividerControls({ composition }: { composition: Composition }) {
  const { design, patch } = composition;
  return (
    <div className="space-y-0.5">
      <Slider label={compose.thickness} min={0} max={28} value={design.divider} onChange={(divider) => patch({ divider }, 'divider')} />
      {hasSplit(design.layout) && <Slider label={compose.split} min={30} max={70} value={design.division} onChange={(division) => patch({ division }, 'split')} />}
      <ColorField label={compose.accent} info={compose.accentInfo} value={design.accent} onChange={(accent) => patch({ accent }, 'accent')} />
    </div>
  );
}
