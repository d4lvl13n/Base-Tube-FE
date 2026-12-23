import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { ControlledThumbnailEditor, ThumbnailEditAction } from '../../components/common/PreciseThumbnailEditor';
import { studioTransportMessage } from '../../api/studioErrors';
import { STUDIO_EDIT_PRESERVE, type StudioEditPreserve } from '../../types/thumbnailStudio';
import { editor as text } from '../copy/editor';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Field';
import { Price } from '../ui/Price';
import { Segmented } from '../ui/Segmented';
import { Select } from '../ui/Select';
import { changedBy, EDIT_PARTS, LONGEST_CHANGE, preciseEditInstruction, REMOVE_TEXT_INSTRUCTION, type EditPart } from './editInstructions';

/** ⌘ Enter or Ctrl Enter, but not the Enter that ends a word in an input method. */
const sends = (event: React.KeyboardEvent) => event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing;

/**
 * Changes a saved version of a project: its text, or anything else in the image. It only
 * asks; the project starts the work, and a new version arrives through `controlled`.
 */
export function VersionEditor({ controlled, disabled }: { controlled: ControlledThumbnailEditor; disabled: boolean }) {
  const { version, panel, onRequestEdit, onRequestOverlay } = controlled;
  /** The text layer over the image, when there is one: changing it is free. */
  const [layer, setLayer] = useState(version.editing);
  const [words, setWords] = useState('');
  const [instruction, setInstruction] = useState(controlled.startWith ?? '');
  const [part, setPart] = useState<EditPart>('custom');
  const [preserve, setPreserve] = useState<StudioEditPreserve[]>([]);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    setLayer(version.editing); setPreserve([]); setInstruction(controlled.startWith ?? ''); setWords(''); setError('');
    // A refreshed signed URL must not clear a text being written.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version.id]);

  const busy = disabled || Boolean(controlled.pending);
  const request = (send: () => void | Promise<unknown>, onStarted?: () => void) => {
    if (busy) return;
    setError('');
    // Never the transport's wording ("Network Error"): a sentence that says what to do.
    const failed = (problem: unknown) => setError(studioTransportMessage(problem, text.startFailed));
    try {
      const result = send();
      if (result && typeof (result as Promise<unknown>).then === 'function')
        (result as Promise<unknown>).then((started) => { if (started && mounted.current) onStarted?.(); }, (problem) => { if (mounted.current) failed(problem); });
    } catch (problem) { failed(problem); }
  };
  const edit = () => {
    if (!instruction.trim()) return;
    const asked = [version, preciseEditInstruction(part, instruction), part, instruction.trim()] as const;
    request(() => (preserve.length ? onRequestEdit(...asked, preserve) : onRequestEdit(...asked)), () => { setInstruction(''); setPreserve([]); });
  };
  const editText = (next: string) => request(
    () => onRequestEdit(version, next ? preciseEditInstruction('headline', next) : REMOVE_TEXT_INSTRUCTION, 'headline', next),
    () => setWords(''),
  );
  const setLayerText = (next: string) => {
    if (onRequestOverlay) request(() => onRequestOverlay(version, next), () => { if (!next) setLayer((current) => current && { ...current, textPlan: { ...current.textPlan, headline: '' } }); });
  };

  // The shortcut presses the button itself, so it can never do what the button would not.
  const changeButton = useRef<HTMLDivElement>(null);
  const wordsButton = useRef<HTMLDivElement>(null);
  const press = (event: React.KeyboardEvent, button: React.RefObject<HTMLDivElement>) => {
    if (!sends(event)) return;
    event.preventDefault();
    button.current?.querySelector('button')?.click();
  };
  const action = (value: ThumbnailEditAction, ref?: React.RefObject<HTMLDivElement>) => (
    <div ref={ref} className="grid min-w-0 content-end">
      {controlled.renderAction ? controlled.renderAction(value) : (
        <Button variant={value.secondary ? 'secondary' : 'primary'} disabled={value.disabled} onClick={value.run}>
          <span>{value.label}{value.kind === 'edit' && <Price credits={controlled.editCredits} />}</span>
        </Button>
      )}
    </div>
  );
  const wordsNow = layer ? layer.textPlan.headline : words;
  const textBusy = busy || (Boolean(layer) && !onRequestOverlay);
  /** The words already on the image: writing them again would change nothing. */
  const wordsOnImage = version.editing?.textPlan.headline ?? '';
  const main: ThumbnailEditAction = layer
    ? { kind: 'overlay', role: 'write', target: 'headline', text: wordsNow, label: text.applyText, disabled: textBusy || !wordsNow.trim() || wordsNow === wordsOnImage, secondary: true, run: () => setLayerText(wordsNow) }
    : { kind: 'edit', role: 'write', target: 'headline', text: words.trim(), label: text.updateText, disabled: textBusy || !words.trim(), secondary: true, run: () => editText(words.trim()) };
  const remove: ThumbnailEditAction = layer
    ? { kind: 'overlay', role: 'remove', target: 'headline', text: '', label: text.removeText, disabled: textBusy || !wordsOnImage.trim(), secondary: true, run: () => setLayerText('') }
    : { kind: 'edit', role: 'remove', target: 'headline', text: '', label: text.removeText, disabled: textBusy, secondary: true, run: () => editText('') };
  const change: ThumbnailEditAction = { kind: 'edit', role: 'change', target: part, preserve, text: instruction.trim(), label: text.apply, disabled: busy || !instruction.trim(), secondary: false, run: edit };

  return (
    <div className="space-y-8 text-st-fg">
      {panel !== 'change' && (
        <div className="space-y-3">
          <Field label={text.words}>
            <Input
              value={wordsNow}
              maxLength={90}
              disabled={textBusy}
              placeholder={text.wordsPlaceholder}
              onChange={({ target }) => (layer ? setLayer({ ...layer, textPlan: { ...layer.textPlan, headline: target.value } }) : setWords(target.value))}
              onKeyDown={(event) => press(event, wordsButton)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">{action(main, wordsButton)}{action(remove)}</div>
        </div>
      )}
      {panel !== 'text' && (
        <div className="space-y-4">
          <Field label={text.change}>
            <Textarea
              rows={3}
              value={instruction}
              maxLength={LONGEST_CHANGE}
              disabled={busy}
              placeholder={text.changePlaceholder}
              onChange={(event) => setInstruction(event.target.value)}
              onKeyDown={(event) => press(event, changeButton)}
            />
          </Field>
          <Segmented
            block
            size="sm"
            className="[&>label]:flex-auto [&>label]:px-2"
            label={text.part}
            value={part}
            disabled={busy}
            options={EDIT_PARTS.map((value) => ({ value, label: text.parts[value] }))}
            onChange={(next) => { setPart(next); setPreserve((items) => items.filter((item) => item !== changedBy(next))); }}
          />
          <fieldset disabled={busy}>
            <legend className="mb-1.5 text-ui-sm font-medium text-st-fg">{text.keep}</legend>
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_EDIT_PRESERVE.map((item) => (
                <KeepChip
                  key={item}
                  label={text.keeps[item]}
                  checked={preserve.includes(item)}
                  disabled={item === changedBy(part)}
                  onChange={(checked) => setPreserve((was) => STUDIO_EDIT_PRESERVE.filter((key) => (key === item ? checked : was.includes(key))))}
                />
              ))}
            </div>
          </fieldset>
          {action(change, changeButton)}
        </div>
      )}
      {error && <p role="alert" className="!mt-3 text-ui-sm text-st-danger-fg">{error}</p>}
      {controlled.onSelectVersion && <VersionSwitch controlled={controlled} />}
    </div>
  );
}

/** A checkbox drawn as a chip: pressed, it holds. */
function KeepChip({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label
      className={cn(
        'relative inline-flex h-7 cursor-pointer select-none items-center gap-1 rounded-full border px-2.5 text-ui-xs font-medium transition-colors duration-150 coarse:h-10 coarse:px-3',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus',
        checked ? 'border-transparent bg-st-fg text-st-shell' : 'border-st-line-strong text-st-fg-2 hover:bg-st-fill-hover hover:text-st-fg',
        disabled && 'pointer-events-none opacity-40',
      )}
    >
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
      {checked && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}
      {label}
    </label>
  );
}

/** Back to the version this one came from, to the first one, or to any. */
function VersionSwitch({ controlled }: { controlled: ControlledThumbnailEditor }) {
  const { version, onSelectVersion } = controlled;
  const versions = controlled.versions ?? [version];
  const parent = versions.find((item) => item.id === version.parentVersionId);
  const [first] = versions;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={!parent} onClick={() => parent && onSelectVersion?.(parent)}>{text.undo}</Button>
      <Button size="sm" disabled={!first || first.id === version.id} onClick={() => onSelectVersion?.(first)}>{text.reset}</Button>
      {versions.length > 1 && (
        <div className="min-w-40 flex-1">
          <Select aria-label={text.version} value={String(version.id)} onChange={({ target }) => { const next = versions.find((item) => String(item.id) === target.value); if (next) onSelectVersion?.(next); }}>
            {versions.map((item, index) => <option key={String(item.id)} value={String(item.id)}>{item.label || (index === 0 ? text.original : text.versionNumber(index + 1))}</option>)}
          </Select>
        </div>
      )}
    </div>
  );
}
