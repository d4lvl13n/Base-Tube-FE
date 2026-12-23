import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCreatePass, usePassDetails, usePublishPass, useUpdateDraftPass } from '../../../../hooks/usePass';
import { useStudioAccount } from '../../../../hooks/useStudioAccount';
import type { Pass, PassVideo, PublishPassRequest } from '../../../../types/pass';
import { forgetForm, keepForm, readKeptForm } from './keptForm';
import { passProblem, type PassProblem } from './passError';
import { EMPTY_PASS, draftChanges, formOfDraft } from './passForm';
import { transformFormToApiFormat, type PassForm } from './types';

/** How often a pass being published is read again. */
const LOOK_AGAIN = 5_000;
/** After this long the server lets go of a publication that never finished, and takes a new one. */
const STUCK_AFTER = 5 * 60_000;

/**
 * One pass, from an empty form to published. The form lives here for all the steps; the draft
 * is what the server has. They are kept apart so that what is published is what is shown.
 */
export function useNewPass(draftId: string) {
  const createPass = useCreatePass();
  const publishPass = usePublishPass();
  const updateDraft = useUpdateDraftPass();
  const draft = usePassDetails(draftId, { enabled: Boolean(draftId) });
  const client = useQueryClient();
  const account = useStudioAccount();

  const [form, setForm] = useState<PassForm>(() => (!draftId && readKeptForm(account)) || EMPTY_PASS);
  /** The form as it was last saved. `null` until there is a draft. */
  const [saved, setSaved] = useState<PassForm | null>(null);
  const [made, setMade] = useState<Pass | null>(null);
  const [saveProblem, setSaveProblem] = useState<PassProblem | null>(null);
  const [publishProblem, setPublishProblem] = useState<PassProblem | null>(null);
  const [work, setWork] = useState<'saving' | 'publishing' | null>(null);
  const working = useRef(false);

  const pass = draft.data ?? made;
  const videos = useKnownVideos(pass);

  // A draft opened from its address fills the form, once: what is typed after that stays.
  useEffect(() => {
    if (!draft.data || saved) return;
    const loaded = formOfDraft(draft.data);
    setForm(loaded);
    setSaved(loaded);
  }, [draft.data, saved]);

  useEffect(() => {
    if (!draftId && !saved && form !== EMPTY_PASS) keepForm(account, form);
  }, [account, draftId, form, saved]);

  const underWay = pass?.publish_status === 'publishing' && work === null;
  const { refetch } = draft;
  // Another page may have left the pass here without its videos, and a draft always has one.
  const withoutVideos = Boolean(draft.data) && !draft.data?.videos?.length;
  useEffect(() => { if (withoutVideos) void refetch(); }, [withoutVideos, refetch]);

  useEffect(() => {
    if (!underWay) return;
    const timer = window.setInterval(() => void refetch(), LOOK_AGAIN);
    return () => window.clearInterval(timer);
  }, [underWay, refetch]);

  // The passes list still shows the draft when the end of the publication was seen here, and not in its answer.
  const published = pass?.publish_status === 'published';
  useEffect(() => { if (published) void client.invalidateQueries({ queryKey: ['creator-passes'] }); }, [published, client]);

  /** One request at a time: a second press while the first one runs does nothing. */
  const run = async (kind: 'saving' | 'publishing', task: () => Promise<string | null>): Promise<string | null> => {
    if (working.current) return null;
    working.current = true;
    setWork(kind);
    try {
      return await task();
    } finally {
      working.current = false;
      setWork(null);
    }
  };

  /** The answers to a change leave the videos out: the pass is read again, here and on its public page. */
  const readAgain = (changed: Pass) => {
    void client.invalidateQueries({ queryKey: ['pass', changed.id] });
    if (changed.slug) void client.invalidateQueries({ queryKey: ['pass', changed.slug] });
  };

  /** Creates the draft, or sends what changed since it was saved. The draft's id once the server has everything. */
  const save = () => run('saving', async () => {
    setSaveProblem(null);
    try {
      let id = pass?.id;
      if (!pass) {
        const created = await createPass.mutateAsync(transformFormToApiFormat(form));
        id = created.id;
        setMade(created);
        forgetForm(account);
      } else {
        const changes = saved && draftChanges(saved, form);
        if (changes) readAgain(await updateDraft.mutateAsync({ passId: pass.id, data: changes }));
      }
      setSaved(form);
      setPublishProblem(null);
      return id ?? null;
    } catch (error) {
      const problem = passProblem(error);
      setSaveProblem(problem);
      // Published or changed elsewhere in the meantime: the page follows.
      if (problem.frozen) void refetch();
      return null;
    }
  });

  const publish = (request: PublishPassRequest) => run('publishing', async () => {
    if (!pass) return null;
    setPublishProblem(null);
    try {
      readAgain(await publishPass.mutateAsync({ passId: pass.id, data: request }));
      return pass.id;
    } catch (error) {
      // The server may have finished, or still be at it, after its answer was lost or came too late.
      const { data } = await refetch();
      const status = data?.publish_status;
      if (status !== 'publishing' && status !== 'published') setPublishProblem(passProblem(error));
      return status === 'published' ? pass.id : null;
    }
  });

  return {
    form,
    /** A change to the form. What went wrong with the last save is no longer about it. */
    change: (next: (form: PassForm) => PassForm) => { setSaveProblem(null); setForm(next); },
    pass,
    videos,
    /** The draft in the address is not in the form yet. */
    loading: Boolean(draftId) && !saved && !draft.isError,
    loadFailed: draft.isError && !saved ? draft : null,
    unsaved: Boolean(saved && draftChanges(saved, form)),
    undoChanges: () => { if (saved) setForm(saved); setSaveProblem(null); },
    save,
    saving: work === 'saving',
    saveProblem,
    published,
    publish,
    publishing: work === 'publishing',
    publishProblem,
    underWay,
    stuck: useTooLong(underWay, STUCK_AFTER),
  };
}

export type NewPass = ReturnType<typeof useNewPass>;

/** The last videos the server named: some of its answers leave them out. */
function useKnownVideos(pass: Pass | null): PassVideo[] {
  const [known, setKnown] = useState<PassVideo[]>([]);
  const latest = pass?.videos;
  if (latest?.length && latest !== known) setKnown(latest);
  return known;
}

function useTooLong(running: boolean, limit: number): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setOver(true), limit);
    return () => { window.clearTimeout(timer); setOver(false); };
  }, [running, limit]);
  return over;
}
