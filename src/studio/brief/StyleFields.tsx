import React, { useEffect, useId, useState } from 'react';
import { STUDIO_LETTERING_CHOICES, studioLettering, studioStyleOverrides, type StudioStyle } from '../../types/thumbnailStudio';
import { studioLanguages } from '../../utils/studioLabels';
import { cn, Field, fieldClass, Segmented, Select, Switch } from '../ui';
import { brief as text } from '../copy/brief';
import type { RuleKey } from './useBrief';

const COLORS = ['primaryColor', 'secondaryColor', 'accentColor'] as const;
const POSITIONS = ['left', 'center', 'right', 'top', 'bottom'] as const;

/** Three color wells side by side. */
export function ColorFields({ style, onChange, disabled }: { style: StudioStyle; onChange: (style: StudioStyle) => void; disabled?: boolean }) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-ui-sm font-medium text-st-fg">{text.colorsLabel}</legend>
      <div className="grid h-9 grid-cols-3 gap-1.5 coarse:h-11">
        {COLORS.map((key) => (
          <span key={key} className="relative overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_var(--st-line-strong)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus" style={{ backgroundColor: style[key] }}>
            <input
              type="color"
              aria-label={text.colors[key]}
              title={text.colors[key]}
              value={style[key]}
              onChange={(event) => onChange({ ...style, [key]: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </span>
        ))}
      </div>
    </fieldset>
  );
}

export function LetteringField({ style, onChange, disabled }: { style: StudioStyle; onChange: (style: StudioStyle) => void; disabled?: boolean }) {
  return (
    <Labelled label={text.lettering}>
      <Select aria-label={text.lettering} value={studioLettering(style)} disabled={disabled} onChange={(event) => onChange({ ...style, ...studioStyleOverrides({ lettering: event.target.value as StudioStyle['lettering'] }) })}>
        {STUDIO_LETTERING_CHOICES.map(([value]) => <option key={value} value={value}>{text.letterings[value]}</option>)}
      </Select>
    </Labelled>
  );
}

export function TextPositionField({ style, onChange, disabled }: { style: StudioStyle; onChange: (style: StudioStyle) => void; disabled?: boolean }) {
  return (
    <Labelled label={text.textPosition}>
      <Select aria-label={text.textPosition} value={style.textPosition} disabled={disabled} onChange={(event) => onChange({ ...style, textPosition: event.target.value as StudioStyle['textPosition'] })}>
        {POSITIONS.map((value) => <option key={value} value={value}>{text.textPositions[value]}</option>)}
      </Select>
    </Labelled>
  );
}

export const OutlineSwitch = ({ style, onChange, disabled }: { style: StudioStyle; onChange: (style: StudioStyle) => void; disabled?: boolean }) => (
  <Switch label={text.outline} checked={style.stroke} disabled={disabled} onChange={(stroke) => onChange({ ...style, stroke })} />
);

/** Whether faces, logos and prices may appear. */
export function RuleSwitches({ value, onChange, disabled }: { value: Record<RuleKey, 'allow' | 'forbid'>; onChange: (key: RuleKey, rule: 'allow' | 'forbid') => void; disabled?: boolean }) {
  return (
    <div className="space-y-2">
      {(['faces', 'logos', 'prices'] as const).map((key) => (
        <div key={key} className="flex items-center justify-between gap-4">
          <span className="text-ui-sm font-medium text-st-fg">{text.rules[key]}</span>
          <Segmented
            size="sm"
            label={text.rules[key]}
            value={value[key]}
            disabled={disabled}
            options={(['allow', 'forbid'] as const).map((rule) => ({ value: rule, label: text.ruleChoices[rule] }))}
            onChange={(rule) => onChange(key, rule)}
          />
        </div>
      ))}
    </div>
  );
}

/** Rules as lines of text, saved when the field is left: at most ten of 200 characters. */
export function OtherRulesField({ value, onChange, placeholder, disabled }: { value: string[]; onChange: (rules: string[]) => void; placeholder?: string; disabled?: boolean }) {
  const saved = value.join('\n');
  const [draft, setDraft] = useState(saved);
  useEffect(() => setDraft(saved), [saved]);
  return (
    <Field label={text.otherRules} info={text.otherRulesInfo}>
      <textarea
        rows={3}
        value={draft}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => onChange(draft.split('\n').map((line) => line.trim().slice(0, 200)).filter(Boolean).slice(0, 10))}
        className={cn(fieldClass, 'block resize-none py-2 leading-relaxed')}
      />
    </Field>
  );
}

/** `automatic` is what an empty choice means: the title's language, or the channel style's. */
export function LanguageField({ value, onChange, automatic, disabled }: { value: string; onChange: (language: string) => void; automatic?: string; disabled?: boolean }) {
  return (
    <Labelled label={text.language}>
      <Select aria-label={text.language} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        {automatic && <option value="">{automatic}</option>}
        {value && !studioLanguages.some(([code]) => code === value) && <option value={value}>{value}</option>}
        {studioLanguages.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </Select>
    </Labelled>
  );
}

/** A label over a control that already carries its own name. */
export function Labelled({ label, aside, className, children }: { label: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
        <span id={id} aria-hidden="true" className="text-ui-sm font-medium text-st-fg">{label}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}
