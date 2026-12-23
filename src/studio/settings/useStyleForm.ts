import { useEffect, useRef, useState } from 'react';
import { defaultStudioSettings, normalizeStudioStyle, studioStyleOverrides, type StudioProfile, type StudioProfileSettings } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';

export interface StyleDraft {
  name: string;
  channel: string;
  isDefault: boolean;
  settings: StudioProfileSettings;
}

/** Settings a creator accepted elsewhere (a suggestion, a finished thumbnail), laid over the ones of the form. */
export function withSuggestions(settings: StudioProfileSettings, accepted: Partial<StudioProfileSettings>): StudioProfileSettings {
  return {
    ...settings,
    language: accepted.language ?? settings.language,
    rules: accepted.rules ?? settings.rules,
    textMode: accepted.textMode ?? settings.textMode,
    style: normalizeStudioStyle({ ...settings.style, ...studioStyleOverrides(accepted.style) }),
    ...('styleAssetId' in accepted ? { styleAssetId: accepted.styleAssetId || null } : {}),
  };
}

const draftOf = (style: StudioProfile | null): StyleDraft => ({
  name: style?.name ?? '',
  channel: style?.youtubeChannelId ?? '',
  isDefault: style?.isDefault ?? false,
  settings: style ? { ...style.settings, style: normalizeStudioStyle(style.settings.style) } : defaultStudioSettings(),
});

/** What is typed in a channel style's form. `base` is the saved version it started from; none for a new one. */
export function useStyleForm(opened: StudioProfile | null, accepted?: Partial<StudioProfileSettings> | null) {
  const [base, setBase] = useState(opened);
  const [draft, setDraft] = useState<StyleDraft>(() => {
    const first = draftOf(opened);
    return !opened && accepted ? { ...first, settings: withSuggestions(first.settings, accepted) } : first;
  });
  const patch = (change: Partial<Omit<StyleDraft, 'settings'>>) => setDraft((current) => ({ ...current, ...change }));
  const patchSettings = (change: Partial<StudioProfileSettings> | ((settings: StudioProfileSettings) => Partial<StudioProfileSettings>)) =>
    setDraft((current) => ({ ...current, settings: { ...current.settings, ...(typeof change === 'function' ? change(current.settings) : change) } }));

  // Suggestions that arrive while the form is open join what is typed. Opening a saved style never takes them.
  const seen = useRef(accepted);
  useEffect(() => {
    if (!accepted || seen.current === accepted) return;
    seen.current = accepted;
    setDraft((current) => ({ ...current, settings: withSuggestions(current.settings, accepted) }));
  }, [accepted]);

  return {
    base,
    draft,
    patch,
    patchSettings,
    /** The saved version won: the form starts again from it. */
    startFrom: (style: StudioProfile) => { setBase(style); setDraft(draftOf(style)); },
    /** What is typed becomes a new channel style; the other one is left alone. */
    becomeNew: () => { setBase(null); patch({ name: text.copyOf(draft.name.slice(0, 70)) }); },
  };
}

export type StyleForm = ReturnType<typeof useStyleForm>;
