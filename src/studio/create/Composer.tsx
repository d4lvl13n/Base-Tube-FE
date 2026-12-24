import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, FileText, Image as ImageIcon, Trash2 } from 'lucide-react';
import type { StudioProfile, StudioProfileRef } from '../../types/thumbnailStudio';
import { Button, cn, IconButton, MenuItem, Segmented, Textarea, YouTubeLogo } from '../ui';
import { brief as text } from '../copy/brief';
import { AddMenu, ReferenceTiles } from '../brief/ReferenceTiles';
import { DropZones } from '../brief/DropZones';
import { ImageFields, StoryFields, StyleTray } from '../brief/BriefFields';
import { filledIn } from '../brief/filled';
import type { Brief } from '../brief/useBrief';
import type { References } from '../brief/useReferences';
import { youtubeLink } from './youtube';

type Tray = 'image' | 'story' | 'style';

/** What only an account can use: images, channel styles, and starting from something else. */
export interface AccountTools {
  references: References;
  profiles: StudioProfile[];
  profilesLoading: boolean;
  profilesError: boolean;
  onRetryProfiles: () => void;
  /** Reads a YouTube video: the one linked, else the one to paste. */
  onVideo: (videoId?: string) => void;
  /** Starts from a script or an existing thumbnail. */
  onFile: (source: 'script' | 'image', file: File) => void;
  /** Chosen by hand, "None" included. */
  onProfile: (profile: StudioProfileRef | null) => void;
}

export interface ComposerProps {
  brief: Brief;
  tools?: AccountTools;
  /** The one main button and its options. */
  action: React.ReactNode;
  onSubmit: () => void;
  onClear?: () => void;
  disabled?: boolean;
  /** Opens this group of settings: a template was used, words are missing. */
  openTray?: { tray: Tray; at: number };
}

/** One box that starts a thumbnail: the idea, its images, and settings that stay closed until wanted. */
export function Composer({ brief, tools, action, onSubmit, onClear, disabled, openTray }: ComposerProps) {
  const { value } = brief;
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLTextAreaElement>(null);
  const [tray, setTray] = useState<Tray | null>(null);
  const trayId = useId();
  const files = useRef<Partial<Record<'script' | 'image', HTMLInputElement | null>>>({});
  useEffect(() => { if (openTray) setTray(openTray.tray); }, [openTray]);
  const link = tools ? youtubeLink(value.videoTitle) : null;

  const filled = filledIn(brief, tools?.references);
  const chips = (tools ? ['image', 'story', 'style'] as const : ['image', 'story'] as const).map((group) => ({ tray: group, label: text[group], set: filled[group] }));

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (event.metaKey || event.ctrlKey) { form.current?.requestSubmit?.(); return; }
      // Enter goes to the button, which shows its price: a second Enter starts.
      form.current?.querySelector<HTMLButtonElement>('button[type="submit"]:not(:disabled)')?.focus();
    } else if (event.key === 'Backspace' && !event.currentTarget.value && tools) {
      const last = tools.references.references[tools.references.references.length - 1];
      if (last && !disabled) tools.references.remove(last.kind, last.id);
    }
  };

  return (
    <form
      ref={form}
      aria-label={text.formLabel}
      noValidate
      onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
      className="relative rounded-2xl bg-st-raised shadow-st-composer transition-shadow duration-200 focus-within:shadow-st-composer-focus"
    >
      {tools && <DropZones disabled={disabled || tools.references.busy} onDrop={tools.references.add} />}
      {tools && <ReferenceTiles references={tools.references} disabled={disabled} className="px-4 pt-4" />}
      <Textarea
        ref={title}
        bare
        rows={2}
        maxHeight={220}
        maxLength={500}
        autoFocus={typeof window !== 'undefined' && window.innerWidth > 768}
        aria-label={text.title}
        placeholder={text.titlePlaceholder}
        value={value.videoTitle}
        disabled={disabled}
        onChange={(event) => brief.patch({ videoTitle: event.target.value.replace(/\n/g, ' ') })}
        onKeyDown={onKeyDown}
        onPaste={(event) => {
          const files = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith('image/'));
          if (tools && files.length) { event.preventDefault(); tools.references.add('subject', files); }
        }}
        className={cn('block px-5 pb-2 pt-4 text-title font-normal leading-relaxed', onClear && value.videoTitle && 'pr-12')}
      />
      {onClear && (
        <IconButton label={text.clear} size="sm" onClick={() => { onClear(); setTray(null); title.current?.focus(); }} disabled={disabled} className="absolute right-3 top-3 text-st-fg-3">
          <Trash2 aria-hidden="true" />
        </IconButton>
      )}
      {/* A link alone is read by the main button. */}
      {link && !link.alone && tools && (
        <div className="flex flex-wrap items-center gap-3 px-5 pb-3">
          <YouTubeLogo className="h-4 w-auto" />
          <Button size="sm" disabled={disabled} onClick={() => tools.onVideo(link.id)}>{text.readVideo}<ArrowRight aria-hidden="true" /></Button>
        </div>
      )}
      {/* One line wherever it fits; the arrows go before anything wraps. */}
      <div className="[container-type:inline-size]">
        <div className="flex flex-wrap items-center gap-x-1 gap-y-3 p-3">
          {tools && (
            <AddMenu references={tools.references} disabled={disabled}>
              <MenuItem icon={<YouTubeLogo label="" className="h-auto" />} onSelect={() => tools.onVideo(link?.id)}>{text.sources.youtube}</MenuItem>
              <MenuItem icon={<FileText aria-hidden="true" />} onSelect={() => files.current.script?.click()}>{text.sources.script}</MenuItem>
              <MenuItem icon={<ImageIcon aria-hidden="true" />} onSelect={() => files.current.image?.click()}>{text.sources.image}</MenuItem>
            </AddMenu>
          )}
          {tools && (['script', 'image'] as const).map((source) => (
            <input
              key={source}
              ref={(node) => { files.current[source] = node; }}
              type="file"
              hidden
              accept={source === 'script' ? '.txt,.srt,.vtt' : 'image/png,image/jpeg,image/webp'}
              aria-label={text.sources[source]}
              onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) tools.onFile(source, file); }}
            />
          ))}
          {chips.map((chip) => (
            <button
              key={chip.tray}
              type="button"
              title={chip.set || undefined}
              aria-expanded={tray === chip.tray}
              aria-controls={`${trayId}-${chip.tray}`}
              onClick={() => setTray((current) => (current === chip.tray ? null : chip.tray))}
              className={cn(
                'flex h-8 min-w-0 items-center gap-1.5 rounded-lg px-2.5 text-ui-sm font-medium text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg coarse:h-10',
                tray === chip.tray && 'bg-st-fill-active text-st-fg',
              )}
            >
              {chip.label}
              {chip.set && <span className="size-1.5 shrink-0 rounded-full bg-st-fg"><span className="sr-only">{chip.set}</span></span>}
              <ChevronDown aria-hidden="true" className={cn('-ml-0.5 size-3.5 shrink-0 text-st-fg-3 transition-transform duration-150 [@container(max-width:54rem)]:hidden', tray === chip.tray && 'rotate-180')} />
            </button>
          ))}
          <Segmented
            size="sm"
            label={text.format}
            value={value.outputFormat}
            disabled={disabled}
            options={(['landscape', 'portrait'] as const).map((format) => ({ value: format, label: text.formats[format] }))}
            onChange={(outputFormat) => brief.patch({ outputFormat })}
            className="ml-1"
          />
          <div className="ml-auto flex flex-wrap items-center gap-2 max-sm:w-full [&>*]:max-sm:flex-1">{action}</div>
        </div>
      </div>
      {chips.map((chip) => (
        <div key={chip.tray} id={`${trayId}-${chip.tray}`} hidden={tray !== chip.tray} className="border-t border-st-line p-5">
          {chip.tray === 'image' && <ImageFields brief={brief} disabled={disabled} />}
          {chip.tray === 'story' && <StoryFields brief={brief} disabled={disabled} />}
          {chip.tray === 'style' && tools && <StyleTray brief={brief} tools={tools} disabled={disabled} />}
        </div>
      ))}
    </form>
  );
}
