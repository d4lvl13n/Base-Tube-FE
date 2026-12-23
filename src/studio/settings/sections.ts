import { settings } from '../copy/settings';

export type SettingsSectionId = 'style' | 'face' | 'credits' | 'account';

export const SETTINGS_PATH = '/ai-thumbnails/settings';
export const SETTINGS_SECTIONS: ReadonlyArray<{ id: SettingsSectionId; label: string }> =
  (['style', 'face', 'credits', 'account'] as const).map((id) => ({ id, label: settings.sections[id] }));

/** Sections that became part of another one. Their addresses are in emails, bookmarks and Stripe's return links. */
const MOVED: ReadonlyMap<string, SettingsSectionId> = new Map([['logos', 'style'], ['preferences', 'style'], ['subscription', 'credits']]);

export const settingsPath = (section: SettingsSectionId, search = '') => `${SETTINGS_PATH}/${section}${search}`;

/** What a settings address shows: a section, the section it moved to, or null for an unknown one. */
export function resolveSection(param: string | undefined): { section: SettingsSectionId; moved: boolean } | null {
  if (param === undefined) return { section: 'style', moved: false };
  const moved = MOVED.get(param);
  if (moved) return { section: moved, moved: true };
  const known = SETTINGS_SECTIONS.find(({ id }) => id === param);
  return known ? { section: known.id, moved: false } : null;
}
