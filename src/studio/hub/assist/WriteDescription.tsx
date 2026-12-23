import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { hasEditorContent, plainTextToEditorHtml } from '../../../utils/descriptionText';
import { hubAssist } from '../../copy/hubAssist';
import { Button, Field, Input, Notice, Skeleton, Textarea } from '../../ui';
import { StepHeader } from './Step';
import { useWrittenDescription, type DescriptionSubject } from './useWrittenDescription';

const text = hubAssist.write;

export interface WriteDescriptionProps extends DescriptionSubject {
  /** Called only on a click. `description` is HTML, ready for `RichTextField`. */
  onUse: (chosen: { description?: string; title?: string }) => void;
  onBack: () => void;
}

/**
 * AI writes a description of a video, a channel or a pass; the creator decides if it is used.
 * A step inside a panel or a page, never a dialog: put it in a `Step`.
 */
export function WriteDescription({ onUse, onBack, ...subject }: WriteDescriptionProps) {
  const { about, title, description } = subject;
  const [keywords, setKeywords] = useState('');
  const [details, setDetails] = useState('');
  const [titleUsed, setTitleUsed] = useState(false);
  const { written, busy, error, write } = useWrittenDescription(subject);

  const start = () => { setTitleUsed(false); void write({ keywords, details }); };
  const useTitle = () => { onUse({ title: written!.title }); setTitleUsed(true); };
  const useDescription = () => { onUse({ description: plainTextToEditorHtml(written!.description) }); onBack(); };

  return (
    <section aria-label={text.title}>
      <StepHeader title={text.title} onBack={onBack} />
      <form noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); if (!busy) start(); }}>
        <Field label={text.keywords}>
          <Input value={keywords} placeholder={text.keywordsPlaceholder} onChange={({ target }) => setKeywords(target.value)} />
        </Field>
        <Field label={text.details}>
          <Textarea rows={3} maxLength={2000} value={details} placeholder={text.detailsPlaceholder[about]} onChange={({ target }) => setDetails(target.value)} />
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" variant={written ? 'secondary' : 'primary'} loading={busy}>{busy ? text.writing : written ? text.again : text.write}</Button>
      </form>

      <div aria-live="polite" className="mt-8 space-y-6">
        {!written && busy && <div className="space-y-2.5">{['w-3/4', 'w-full', 'w-5/6', 'w-1/2'].map((width) => <Skeleton key={width} className={`h-3.5 ${width}`} />)}</div>}
        {written?.title && written.title !== title && (
          <Suggestion label={text.titleSuggestion} action={titleUsed ? null : <Button size="sm" onClick={useTitle}>{text.useTitle}</Button>}>{written.title}</Suggestion>
        )}
        {titleUsed && <p className="flex items-center gap-1.5 text-ui-sm text-st-fg-2"><Check aria-hidden="true" className="size-4" />{text.titleUsed}</p>}
        {written && (
          <Suggestion label={text.suggestion} action={<Button size="sm" variant="solid" onClick={useDescription}>{hasEditorContent(description) ? text.replace : text.use}</Button>}>
            {written.description}
          </Suggestion>
        )}
      </div>
    </section>
  );
}

function Suggestion({ label, action, children }: { label: string; action: React.ReactNode; children: string }) {
  return (
    <section aria-label={label}>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h4 className="text-ui-sm font-medium text-st-fg">{label}</h4>
        {action}
      </div>
      {/* The blank lines and bullets are part of the text. */}
      <p className="whitespace-pre-wrap break-words text-ui leading-relaxed text-st-fg-2">{children}</p>
    </section>
  );
}
