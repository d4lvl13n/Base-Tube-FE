import React, { useState } from 'react';
import { PreciseThumbnailEditor } from '../../../components/common/PreciseThumbnailEditor';
import { ThumbnailConceptComparison } from '../../../components/common/ThumbnailConceptComparison';
import { ThumbnailSubjectPicker } from '../../../components/common/ThumbnailSubjectPicker';
import { editorHtmlToPlainText } from '../../../utils/descriptionText';
import { hubAssist } from '../../copy/hubAssist';
import { Button, Field, Input, MakingTile, Notice, Segmented, Select, Textarea, Thumb } from '../../ui';
import { ChooseThumbnail } from './ChooseThumbnail';
import { StepHeader } from './Step';
import { useCreatedThumbnails, type ThumbnailBriefFields, type ThumbnailVideo } from './useCreatedThumbnails';

const text = hubAssist.thumbnail;
const SHAPES = { landscape: 'landscape', short: 'portrait' } as const;
const START: ThumbnailBriefFields = { hook: '', idea: '', format: 'landscape', style: '', photo: null };

export interface CreateThumbnailProps extends ThumbnailVideo {
  /** The address of the chosen image, only after a click. */
  onUse: (imageUrl: string) => void;
  onBack: () => void;
}

/**
 * AI creates three thumbnails for a video and the creator picks one. Nothing is requested until
 * the button is pressed. A step inside a panel or a page, never a dialog: put it in a `Step`,
 * which keeps what was created when the creator goes back.
 */
export function CreateThumbnail({ onUse, onBack, ...video }: CreateThumbnailProps) {
  const [fields, setFields] = useState(START);
  const [chosenKey, setChosenKey] = useState('');
  const [tool, setTool] = useState<'change' | 'opinions' | null>(null);
  const { created, busy, error, create, replace, refine, refining } = useCreatedThumbnails(video);
  const set = (part: Partial<ThumbnailBriefFields>) => setFields((previous) => ({ ...previous, ...part }));
  const chosen = created.find(({ key }) => key === chosenKey);

  const start = async () => {
    const first = await create(fields);
    if (first) { setChosenKey(first.key); setTool(null); }
  };

  return (
    <section aria-label={text.title}>
      <StepHeader title={text.title} info={text.limit} onBack={onBack} />
      <form noValidate onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); if (!busy) void start(); }}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <Field label={text.hook}>
            <Input value={fields.hook} maxLength={1000} placeholder={text.hookPlaceholder} onChange={({ target }) => set({ hook: target.value })} />
          </Field>
          <Field label={text.idea}>
            <Textarea rows={2} value={fields.idea} placeholder={text.ideaPlaceholder} onChange={({ target }) => set({ idea: target.value })} />
          </Field>
          <ThumbnailSubjectPicker value={fields.photo} onChange={(photo) => set({ photo })} disabled={busy} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p aria-hidden="true" className="mb-1.5 min-h-5 text-ui-sm font-medium text-st-fg">{text.format}</p>
              <Segmented block label={text.format} value={fields.format} disabled={busy} onChange={(format) => set({ format })} options={[{ value: 'landscape', label: text.formats.landscape }, { value: 'short', label: text.formats.short }]} />
            </div>
            <Field label={text.style}>
              <Select value={fields.style} disabled={busy} onChange={({ target }) => set({ style: target.value })}>
                {Object.entries(text.styles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </Field>
          </div>
        </fieldset>
        {error && <Notice tone="danger" className="mt-4">{error}</Notice>}
        <Button type="submit" variant={created.length ? 'secondary' : 'primary'} loading={busy} disabled={refining} className="mt-5">{created.length ? text.more : text.create}</Button>
      </form>

      <p role="status" className="sr-only">{busy ? text.making : created.length ? text.ready(created.length) : ''}</p>
      {busy && (
        <div className="mt-6 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((place) => <MakingTile key={place} shape={SHAPES[fields.format]} label={place === 1 ? text.making : ''} />)}
        </div>
      )}
      {chosen && (
        <div className="mt-6">
          <Thumb src={chosen.imageUrl} alt={chosen.name} fit="contain" eager shape={SHAPES[chosen.format]} className={chosen.format === 'short' ? 'mx-auto max-w-60' : undefined} />
          <ChooseThumbnail created={created} value={chosenKey} disabled={refining} onChange={setChosenKey} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="solid" disabled={refining} onClick={() => { onUse(chosen.imageUrl); onBack(); }}>{text.use}</Button>
            <Button aria-expanded={tool === 'change'} disabled={refining} onClick={() => setTool(tool === 'change' ? null : 'change')}>{text.change}</Button>
            {created.length > 1 && <Button aria-expanded={tool === 'opinions'} onClick={() => setTool(tool === 'opinions' ? null : 'opinions')}>{text.opinions}</Button>}
          </div>
          {tool === 'change' && (
            <PreciseThumbnailEditor
              key={chosen.key}
              initial={chosen}
              disabled={busy}
              onRefine={(version, instruction) => refine(version, instruction, chosen.format)}
              onChange={(version) => replace(chosen.key, version)}
            />
          )}
          {/* Paid with credits, on a button that shows the price: nothing is asked before it is opened. */}
          {tool === 'opinions' && (
            <ThumbnailConceptComparison
              concepts={created.map(({ key, imageUrl, name }) => ({ id: key, imageUrl, name }))}
              context={{ title: video.title, description: [editorHtmlToPlainText(video.description), fields.hook].filter(Boolean).join('\n') }}
            />
          )}
        </div>
      )}
    </section>
  );
}
