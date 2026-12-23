import { useState } from 'react';
import { thumbnailStudioApi, studioError } from '../../api/thumbnailStudio';
import type { StudioProfile } from '../../types/thumbnailStudio';
import { styleLimitProblem, type StyleLimitProblem } from './planLimit';
import type { StyleForm } from './useStyleForm';

/** Why a channel style was not saved. After a conflict, `latest` is the version that won, if there still is one. */
export type SaveProblem = { kind: 'conflict'; latest: StudioProfile | null } | { kind: 'error'; message: string } | { kind: 'refused'; refusal: StyleLimitProblem };

/**
 * Saves and removes the channel style of a form. A version changed somewhere else is never
 * overwritten: the server refuses it and the form keeps what was typed.
 */
export function useSaveStyle(form: StyleForm, refresh: () => Promise<StudioProfile[]>) {
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const { base, draft } = form;

  const run = async (what: 'save' | 'remove', send: () => Promise<StudioProfile>): Promise<StudioProfile | null> => {
    setBusy(what);
    setProblem(null);
    try {
      const saved = await send();
      await refresh();
      return saved;
    } catch (failure) {
      const refusal = styleLimitProblem(failure);
      const { code, message } = studioError(failure);
      if (code === 'PROFILE_CHANGED') {
        const styles = await refresh();
        setProblem({ kind: 'conflict', latest: styles.find((style) => style.id === base?.id) ?? null });
      } else if (refusal) {
        setProblem({ kind: 'refused', refusal });
        if (refusal.kind === 'readOnly') await refresh();
      } else {
        setProblem({ kind: 'error', message });
      }
      return null;
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    problem,
    clear: () => setProblem(null),
    save: () => {
      const body = { name: draft.name.trim(), settings: draft.settings, youtubeChannelId: draft.channel.trim() || null, isDefault: draft.isDefault };
      return run('save', () => (base ? thumbnailStudioApi.patchProfile(base.id, base.version, body) : thumbnailStudioApi.createProfile(body)));
    },
    /** The server keeps it, out of every list. */
    remove: () => run('remove', () => thumbnailStudioApi.patchProfile(base!.id, base!.version, { archived: true })),
  };
}
