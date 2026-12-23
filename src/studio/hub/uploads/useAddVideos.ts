import { useState } from 'react';
import type { RejectedUploadFile } from '@basetube/api';
import type { DraftWorkspaceApi } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { toast } from '../../ui';

/** Files that were not taken, and why. */
export interface RefusedFiles {
  refused: RejectedUploadFile[];
  /** Files given to waiting drafts that are not theirs. */
  unmatched: File[];
}

const NOTHING: RefusedFiles = { refused: [], unmatched: [] };
const sameName = (a: string, b: string) => a.normalize('NFC') === b.normalize('NFC');

/** Files become drafts at once, and their uploads start. `onAdded` receives the keys of the new drafts. */
export function useAddVideos(workspace: DraftWorkspaceApi, channelId: number | null, onAdded: (keys: string[]) => void) {
  const [refusedFiles, setRefusedFiles] = useState(NOTHING);
  const [spoken, setSpoken] = useState('');

  const giveBack = async (files: File[]) => {
    const { resumed, restarted, unmatched } = await workspace.resumeWithFiles(files);
    if (resumed + restarted > 0) toast.success(hubUploads.waiting.continued(resumed + restarted));
    return unmatched;
  };

  const add = async (files: File[]) => {
    if (!channelId || files.length === 0) return;
    setRefusedFiles(NOTHING);
    // The file a draft waits for continues that draft: it must not make a second one.
    const awaited = files.filter((file) => workspace.waitingForFile.some(({ filename, sizeBytes }) => sameName(filename, file.name) && sizeBytes === file.size));
    const others = awaited.length ? await giveBack(awaited) : [];
    const news = [...files.filter((file) => !awaited.includes(file)), ...others];
    if (news.length === 0) return;
    const { added, rejected } = await workspace.addFiles(news, channelId);
    if (added.length > 0) { setSpoken(hubUploads.add.added(added.length)); onAdded(added); }
    setRefusedFiles({ refused: rejected, unmatched: [] });
  };

  /** Files chosen for the waiting drafts only: one that is not theirs is named, never added in silence. */
  const resume = async (files: File[]) => setRefusedFiles({ refused: [], unmatched: await giveBack(files) });

  return { add, resume, refusedFiles, dismiss: () => setRefusedFiles(NOTHING), spoken };
}
