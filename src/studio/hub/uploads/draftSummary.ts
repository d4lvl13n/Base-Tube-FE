import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { isPublished, type TechnicalState } from './draftStatus';

const words = hubUploads.list;

export interface DraftSummary {
  text: string;
  /** The creator has something to do. */
  attention: boolean;
  /** Only while bytes move. */
  percent: number | null;
}

/** One line for a draft in the list: what is wrong first, then how far it is. */
export function draftSummary(draft: WorkspaceDraft, technical: TechnicalState, ready: boolean): DraftSummary {
  const { record, runtime } = draft;
  const told = (text: string, attention = false): DraftSummary => ({ text, attention, percent: null });

  if (technical.tone === 'attention') return told(technical.label, true);
  if (['failed', 'auth_required', 'conflict', 'invalid'].includes(runtime.save) || record.thumbnail?.status === 'failed') return told(words.notSaved, true);
  if (['failed', 'auth_required', 'blocked'].includes(runtime.publish)) return told(isPublished(draft) ? words.published : words.notPublished, !isPublished(draft));
  if (runtime.publish === 'publishing' || runtime.publish === 'verifying' || record.publication?.state === 'published') return told(words.publishing);
  if (isPublished(draft)) return told(words.published);
  if (technical.percent !== null) return { text: technical.label, attention: false, percent: technical.percent };
  return told(ready ? words.readyToPublish : technical.label);
}
