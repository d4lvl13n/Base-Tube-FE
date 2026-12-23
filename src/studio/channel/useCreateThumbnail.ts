import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { StudioErrorInfo } from '../../api/studioErrors';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { studioCreateUrlForIdea } from '../../utils/studioDraft';
import { toast } from '../ui';
import type { Remake } from './readRemakes';
import { isPrivate } from './reportParts';
import type { Handoff } from './useHandoff';

export interface CreateThumbnail {
  start: (remake: Remake, videoId: string, videoTitle: string) => Promise<void>;
  /** The key of the suggestion being opened. */
  busy: string | null;
  failure: { key: string; error: StudioErrorInfo } | null;
}

/**
 * One click from a suggestion to the editor. When the server knows the suggestion it makes
 * the project, with the real thumbnail in it; else the create page opens with the brief
 * written. Neither makes an image nor costs credits.
 */
export function useCreateThumbnail(audit: ChannelPackagingAuditV2, handoff: Handoff): CreateThumbnail {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<CreateThumbnail['failure']>(null);
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const start: CreateThumbnail['start'] = async (remake, videoId, videoTitle) => {
    if (busy || handoff.busy) return;
    const selection = { videoId, experimentId: remake.experiment.id };
    setBusy(remake.key);
    setFailure(null);
    const known = await handoff.canCreate(selection);
    const { result, error } = known ? await handoff.create([selection]) : { result: null, error: null };
    // The creator left meanwhile: the project waits in the list, and the page stays where it is.
    if (!here.current) return;
    setBusy(null);
    if (!known) {
      // Advice based on private numbers stays in the report: only the title goes along.
      navigate(studioCreateUrlForIdea(videoTitle, isPrivate(audit) ? '' : remake.change, handoff.account));
      return;
    }
    if (error) { setFailure({ key: remake.key, error }); return; }
    const project = result?.projects[0];
    if (!result || !project) return;
    const notes = result.review.flatMap((row) => row.warnings);
    if (notes.length) toast.info(notes.join(' '));
    navigate(`/ai-thumbnails/projects/${project.id}`);
  };

  return { start, busy, failure };
}
