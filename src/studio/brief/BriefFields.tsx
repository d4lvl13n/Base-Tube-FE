import React from 'react';
import type { StudioProfile, StudioProfileRef } from '../../types/thumbnailStudio';
import { cn, Button, Field, InfoTip, Input, LoadError, Segmented, Select, Textarea } from '../ui';
import { brief as text } from '../copy/brief';
import { CompositionPicker } from './CompositionPicker';
import { LookPicker } from './LookPicker';
import { ColorFields, Labelled, LanguageField, LetteringField, OtherRulesField, RuleSwitches } from './StyleFields';
import type { Brief, TextMode } from './useBrief';
import type { References } from './useReferences';

const MODES: TextMode[] = ['suggest', 'exact', 'none'];

/** `narrow`: the fields stand in a side panel, one per line. */
interface FieldsProps { brief: Brief; disabled?: boolean; narrow?: boolean }

const Grid = ({ narrow, children }: { narrow?: boolean; children: React.ReactNode }) => (
  <div className={cn('grid gap-5', !narrow && 'sm:grid-cols-2')}>{children}</div>
);

/** What the image shows and the words on it. */
export function ImageFields({ brief, disabled, narrow, suggest }: FieldsProps & { suggest?: React.ReactNode }) {
  return (
    <div className="space-y-5" data-narrow={narrow || undefined}>
      <Field label={text.scene}>
        <Textarea data-fill="scene" rows={2} maxLength={3000} maxHeight={200} disabled={disabled} placeholder={text.scenePlaceholder} value={brief.value.visualDirection} onChange={(event) => brief.patch({ visualDirection: event.target.value })} />
      </Field>
      <Labelled label={text.text} aside={suggest}>
        <div className={cn('flex gap-3', narrow ? 'flex-col' : 'flex-col sm:flex-row')}>
          <Segmented label={text.text} value={brief.text.mode as TextMode} disabled={disabled} options={MODES.map((mode) => ({ value: mode, label: text.textModes[mode] }))} onChange={brief.setTextMode} block={narrow} className="max-sm:flex" />
          {brief.text.mode === 'exact' && (
            <Input aria-label={text.words} maxLength={90} disabled={disabled} placeholder={text.wordsPlaceholder} value={brief.text.value} onChange={(event) => brief.setWords(event.target.value)} className={cn('min-w-0', !narrow && 'sm:flex-1')} />
          )}
        </div>
      </Labelled>
      <CompositionPicker value={brief.value.layout} disabled={disabled} onChange={(layout) => brief.patch({ layout })} />
    </div>
  );
}

/** What happens in the video. */
export function StoryFields({ brief, disabled, narrow }: FieldsProps) {
  const { language } = brief;
  return (
    <div className="space-y-5">
      <Grid narrow={narrow}>
        <Field label={text.hook} info={text.hookInfo}>
          <Input maxLength={1000} disabled={disabled} value={brief.value.creatorHook} onChange={(event) => brief.patch({ creatorHook: event.target.value })} />
        </Field>
        <LanguageField value={language.value} disabled={disabled} automatic={(language.fromStyle ? text.fromStyle : text.automatic)(language.automatic)} onChange={brief.setLanguage} />
      </Grid>
      <Field label={text.description}>
        <Textarea rows={3} maxLength={3000} maxHeight={280} disabled={disabled} value={brief.value.summary} onChange={(event) => brief.patch({ summary: event.target.value })} />
      </Field>
    </div>
  );
}

export interface StyleTools {
  references: References;
  profiles: StudioProfile[];
  profilesLoading: boolean;
  profilesError: boolean;
  onRetryProfiles: () => void;
  /** A project applies a channel style itself; without it the choice is written in the brief. */
  onProfile?: (profile: StudioProfileRef | null) => void;
  /** What stands beside the choice, for example the way to the styles. */
  profileAside?: React.ReactNode;
}

/** The channel style, the look to copy, and what differs for this thumbnail. */
export function StyleTray({ brief, tools, disabled, narrow }: FieldsProps & { tools: StyleTools }) {
  const { profiles } = tools;
  return (
    <div className="space-y-5" data-narrow={narrow || undefined}>
      <Labelled label={text.channelStyle} aside={tools.profileAside}>
        <Select
          aria-label={text.channelStyle}
          value={brief.value.profile?.id || ''}
          disabled={disabled || tools.profilesLoading}
          onChange={(event) => {
            const profile = profiles.find((item) => item.id === event.target.value);
            const chosen = profile ? { id: profile.id, version: profile.version } : null;
            if (tools.onProfile) tools.onProfile(chosen);
            else brief.patch({ profile: chosen });
          }}
        >
          <option value="">{text.noChannelStyle}</option>
          {profiles.map((profile) => <option key={profile.id} value={profile.id} disabled={profile.readOnly}>{profile.readOnly ? text.readOnly(profile.name) : profile.name}</option>)}
        </Select>
        {tools.profilesError && <LoadError className="mt-2" onRetry={tools.onRetryProfiles}>{text.channelStylesFailed}</LoadError>}
      </Labelled>
      <LookPicker references={tools.references} disabled={disabled} />
      <OwnStyle brief={brief} disabled={disabled} narrow={narrow} />
      <Grid narrow={narrow}>
        <RuleSwitches value={brief.rules as Record<'faces' | 'logos' | 'prices', 'allow' | 'forbid'>} disabled={disabled} onChange={brief.setRule} />
        <OtherRulesField value={brief.value.overrides.rules?.additional || []} placeholder={brief.inherited.rules.additional.join('\n')} disabled={disabled} onChange={brief.setOtherRules} />
      </Grid>
      {brief.styleChanged && <Button size="sm" variant="ghost" disabled={disabled} onClick={brief.resetStyle} className="-ml-2.5">{brief.styleName ? text.resetStyle : text.resetPlain}</Button>}
    </div>
  );
}

/** The colors and the lettering are on screen only once they are chosen: seen, they are used. */
function OwnStyle({ brief, disabled, narrow }: FieldsProps) {
  const modes = text.ownStyleModes;
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 flex items-center gap-1.5 text-ui-sm font-medium text-st-fg">{text.ownStyle}{!brief.styleName && <InfoTip label={text.ownStyle}>{text.ownStyleInfo}</InfoTip>}</legend>
      <Segmented
        label={text.ownStyle}
        block={narrow}
        value={brief.ownStyle ? 'own' : 'automatic'}
        disabled={disabled}
        options={[{ value: 'automatic', label: brief.styleName ? modes.channel : modes.automatic }, { value: 'own', label: modes.own }]}
        onChange={(mode) => brief.setOwnStyle(mode === 'own')}
      />
      {brief.ownStyle && (
        <div className="mt-4">
          <Grid narrow={narrow}>
            <ColorFields style={brief.style} disabled={disabled} onChange={brief.setStyle} />
            <LetteringField style={brief.style} disabled={disabled} onChange={brief.setStyle} />
          </Grid>
        </div>
      )}
    </fieldset>
  );
}
