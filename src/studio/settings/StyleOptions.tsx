import React from 'react';
import { ColorFields, Labelled, LanguageField, LetteringField, OtherRulesField, OutlineSwitch, RuleSwitches, TextPositionField } from '../brief/StyleFields';
import { studioLettering, type StudioProfileSettings } from '../../types/thumbnailStudio';
import { studioLanguages } from '../../utils/studioLabels';
import { brief } from '../copy/brief';
import { channelStyles as text } from '../copy/settings';
import { cn, Disclosure, Field, Input, Segmented } from '../ui';
import { Palette, StyleSample } from './StyleSample';
import type { StyleForm } from './useStyleForm';

/** "Français, no prices": what differs from a plain channel style, on one line. */
export function rulesSummary({ language, rules, textMode }: StudioProfileSettings): string {
  return [
    studioLanguages.find(([code]) => code === language)?.[1] ?? language,
    ...(textMode === 'none' ? [text.without.text] : []),
    ...(['faces', 'logos', 'prices'] as const).filter((key) => rules[key] === 'forbid').map((key) => text.without[key]),
  ].join(', ');
}

/** Everything a channel style can also say. Closed: what is chosen reads on each line. */
export function StyleOptions({ form, disabled, narrow, open }: { form: StyleForm; disabled: boolean; narrow: boolean; open: boolean }) {
  const { draft: { settings, channel }, patch, patchSettings } = form;
  const design = { style: settings.style, onChange: (style: StudioProfileSettings['style']) => patchSettings({ style }), disabled };
  const pair = cn('grid gap-4', !narrow && 'sm:grid-cols-2');
  return (
    <div className="border-y border-st-line">
      <Disclosure
        summary={text.design}
        defaultOpen={open}
        value={
          <span className="flex items-center gap-2">
            <Palette style={settings.style} className="h-4 w-10 shrink-0 rounded" />
            <span className="truncate">{brief.letterings[studioLettering(settings.style)]}</span>
          </span>
        }
      >
        <div className={cn(pair, 'items-start gap-x-6')}>
          <StyleSample style={settings.style} className="aspect-video rounded-xl" />
          <div className="space-y-4">
            <ColorFields {...design} />
            <div className="grid grid-cols-2 gap-3">
              <LetteringField {...design} />
              <TextPositionField {...design} />
            </div>
            <OutlineSwitch {...design} />
          </div>
        </div>
      </Disclosure>
      <Disclosure summary={text.rules} defaultOpen={open} value={rulesSummary(settings)}>
        <div className={cn(pair, 'items-start gap-x-6')}>
          <div className="space-y-4">
            <LanguageField value={settings.language} onChange={(language) => patchSettings({ language })} disabled={disabled} />
            <Labelled label={text.words}>
              <Segmented
                block
                label={text.words}
                value={settings.textMode}
                disabled={disabled}
                options={(['suggest', 'none'] as const).map((value) => ({ value, label: text.wordModes[value] }))}
                onChange={(textMode) => patchSettings({ textMode })}
              />
            </Labelled>
          </div>
          <div className="space-y-4">
            <RuleSwitches value={settings.rules} disabled={disabled} onChange={(key, rule) => patchSettings(({ rules }) => ({ rules: { ...rules, [key]: rule } }))} />
            <OtherRulesField value={settings.rules.additional} disabled={disabled} onChange={(additional) => patchSettings(({ rules }) => ({ rules: { ...rules, additional } }))} />
          </div>
        </div>
      </Disclosure>
      <Disclosure summary={text.channel} value={channel}>
        <Field label={text.channelId} info={text.channelInfo}>
          <Input maxLength={64} value={channel} disabled={disabled} autoComplete="off" spellCheck={false} onChange={(event) => patch({ channel: event.target.value })} />
        </Field>
      </Disclosure>
    </div>
  );
}
