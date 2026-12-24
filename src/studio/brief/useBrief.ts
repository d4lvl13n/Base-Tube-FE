import { useMemo, useRef } from 'react';
import {
  defaultStudioSettings,
  normalizeStudioStyle,
  studioStyleOverrides,
  type StudioBriefInputV1,
  type StudioProfile,
  type StudioRevision,
  type StudioStyle,
} from '../../types/thumbnailStudio';
import { studioAutoLanguage } from '../../utils/studioLanguage';
import { studioLanguages } from '../../utils/studioLabels';

export type TextMode = 'suggest' | 'exact' | 'none';
export type RuleKey = 'faces' | 'logos' | 'prices';

export const languageName = (code: string) => studioLanguages.find(([id]) => id === code)?.[1] || code;

/**
 * A brief as the screens edit it: what the creator chose, laid over what the channel style
 * brings. A choice equal to the channel style's is not stored, so changing the style follows.
 */
export function useBrief({ value, onChange, profile, revision }: {
  value: StudioBriefInputV1;
  onChange: (value: StudioBriefInputV1) => void;
  profile?: StudioProfile | null;
  revision?: StudioRevision;
}) {
  const latest = useRef(value);
  latest.current = value;
  const change = useRef(onChange);
  change.current = onChange;
  // Words written before trying another choice come back with "My words".
  const words = useRef('');
  if (value.overrides.text?.value) words.current = value.overrides.text.value;
  // So do the colors and lettering chosen before going back to "Automatic".
  const look = useRef<StudioBriefInputV1['styleOverrides']>({});
  const settings = profile?.settings || revision?.profileSnapshot?.settings;
  const inherited = useMemo(() => settings || defaultStudioSettings(), [settings]);

  const actions = useMemo(() => {
    const update = (edit: (current: StudioBriefInputV1) => StudioBriefInputV1) => {
      latest.current = edit(latest.current);
      change.current(latest.current);
    };
    const override = (patch: Partial<StudioBriefInputV1['overrides']>, drop: Array<keyof StudioBriefInputV1['overrides']> = []) =>
      update((current) => {
        const overrides = { ...current.overrides, ...patch };
        drop.forEach((key) => delete overrides[key]);
        return { ...current, overrides };
      });
    return {
      update,
      override,
      patch: (patch: Partial<StudioBriefInputV1>) => update((current) => ({ ...current, ...patch })),
      setTextMode: (mode: TextMode) =>
        mode === inherited.textMode ? override({}, ['text']) : override({ text: { mode, value: mode === 'exact' ? words.current : '' } }),
      setWords: (next: string) => { words.current = next; override({ text: { mode: 'exact', value: next } }); },
      setLanguage: (language: string) => (language ? override({ language }) : override({}, ['language'])),
      setRule: (key: RuleKey, rule: 'allow' | 'forbid') => {
        const rules = { ...latest.current.overrides.rules };
        if (rule === inherited.rules[key]) delete rules[key];
        else rules[key] = rule;
        override({ rules });
      },
      /** An empty field shows the channel style's rules: they stay, an empty list would drop them. */
      setOtherRules: (additional: string[]) => {
        const rules = { ...latest.current.overrides.rules, additional };
        if (!additional.length) delete (rules as Partial<typeof rules>).additional;
        override({ rules });
      },
      setStyle: (next: StudioStyle) =>
        update((current) => {
          const resolved = normalizeStudioStyle({ ...inherited.style, ...studioStyleOverrides(current.styleOverrides) });
          const changed = Object.fromEntries(Object.entries(next).filter(([key, setting]) => resolved[key as keyof StudioStyle] !== setting));
          return { ...current, styleOverrides: { ...current.styleOverrides, ...changed } };
        }),
      /** Every color and the lettering are stored at once: what is on screen is what the image gets. */
      setOwnStyle: (own: boolean) =>
        update((current) => {
          if (!own) { look.current = current.styleOverrides; return { ...current, styleOverrides: {} }; }
          const { primaryColor, secondaryColor, accentColor, lettering } = normalizeStudioStyle({ ...inherited.style, ...studioStyleOverrides(look.current) });
          return { ...current, styleOverrides: { ...look.current, ...studioStyleOverrides({ primaryColor, secondaryColor, accentColor, lettering }) } };
        }),
      /** The look, colors, lettering and rules as the channel style says, or nothing without one. */
      resetStyle: () =>
        update((current) => {
          const overrides = { ...current.overrides };
          delete overrides.rules;
          delete overrides.styleAssetId;
          return { ...current, overrides, styleOverrides: {} };
        }),
    };
  }, [inherited]);

  const chosen = value.overrides.text || { mode: inherited.textMode as TextMode, value: '' };
  const styleLanguage = settings?.language;
  return {
    value,
    inherited,
    /** A channel style is in use, live or as it was when the project was saved. */
    styleName: profile?.name || revision?.profileSnapshot?.name || null,
    text: chosen,
    /** "My words" without words cannot start: the server refuses it. */
    wordsMissing: chosen.mode === 'exact' && !chosen.value.trim(),
    language: { value: value.overrides.language || '', name: languageName(value.overrides.language || ''), automatic: languageName(styleLanguage || studioAutoLanguage(value)), fromStyle: Boolean(styleLanguage) },
    style: normalizeStudioStyle({ ...inherited.style, ...studioStyleOverrides(value.styleOverrides) }),
    /** Off, the channel style decides or, without one, each idea: the server imposes nothing. */
    ownStyle: Object.keys(value.styleOverrides).length > 0,
    rules: { ...inherited.rules, ...value.overrides.rules },
    styleChanged: Object.keys(value.styleOverrides).length > 0 || Object.keys(value.overrides.rules || {}).length > 0 || (value.overrides.styleAssetId !== undefined && value.overrides.styleAssetId !== inherited.styleAssetId),
    ...actions,
  };
}

export type Brief = ReturnType<typeof useBrief>;
