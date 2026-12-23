import { useState } from 'react';
import { useUploadQueueContext, useUploadSession } from '../../../contexts/UploadQueueContext';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { common } from '../../copy/common';
import { hubUploads } from '../../copy/hubUploads';
import type { TechnicalAction, TechnicalState } from './draftStatus';
import { useFilePicker } from './useFilePicker';

const words = hubUploads.file;

const LABELS: Record<Exclude<TechnicalAction, 'none'>, string> = {
  cancel: words.cancel,
  sign_in: hubUploads.notices.signInAction,
  choose_file: words.choose,
  send_again: words.choose,
  retry_now: words.retryNow,
  verify_cancel: words.checkAgain,
  retry_processing: words.retryProcessing,
  retry_create: common.retry,
};

/** The one thing to do about the file of a draft. `input` must be drawn for the actions that choose a file. */
export function useFileAction({ key, entry }: WorkspaceDraft, technical: TechnicalState, workspace: DraftWorkspaceApi) {
  const queue = useUploadQueueContext();
  const session = useUploadSession();
  const [busy, setBusy] = useState(false);
  /** Why the last action did nothing: the wrong file, a refused retry. */
  const [message, setMessage] = useState<string | null>(null);

  const during = async (work: () => Promise<string | null | void>) => {
    setBusy(true);
    setMessage(null);
    try { setMessage((await work()) || null); } finally { setBusy(false); }
  };
  const picker = useFilePicker(words.choose, ([file]) => void during(() => workspace.attachFile(key, file)));
  const cancel = () => { if (entry) void during(async () => { await queue.abortEntry(entry.localId); }); };

  const run = () => {
    switch (technical.action) {
      case 'cancel': cancel(); break;
      case 'sign_in': void during(async () => { await session.requestSignIn(); }); break;
      case 'choose_file':
      case 'send_again': picker.choose(); break;
      case 'retry_now': if (entry) void during(() => queue.retryEntry(entry.localId)); break;
      case 'verify_cancel': if (entry) void during(() => queue.verifyEntry(entry.localId)); break;
      case 'retry_processing': void during(() => workspace.retryProcessing(key)); break;
      case 'retry_create': workspace.retryCreate(key); break;
      default: break;
    }
  };
  return { label: technical.action === 'none' ? null : LABELS[technical.action], run, cancel, busy, message, input: picker.input };
}
