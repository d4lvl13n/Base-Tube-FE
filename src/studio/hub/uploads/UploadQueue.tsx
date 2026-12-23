import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, X } from 'lucide-react';
import '@fontsource-variable/geist';
import '../../ui/studio.css';
import { describeUploadError } from '../../../components/upload/uploadCopy';
import { uploadPhase, type UploadPhase } from '../../../components/upload/uploadPhase';
import { useDraftWorkspaceContext } from '../../../contexts/DraftWorkspaceContext';
import type { UploadQueueApi, UploadQueueViewEntry } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/feedback';
import { IconButton } from '../../ui/IconButton';
import { UploadRow } from './UploadRow';
import { useFilePicker } from './useFilePicker';

const text = hubUploads.queue;
const PHASES: readonly UploadPhase[] = ['uploading', 'processing', 'ready', 'failed'];

/** With nothing left to tell, the list folds to its first line after this long. */
export const IDLE_COLLAPSE_MS = 30_000;

/**
 * The uploads that run while the creator is elsewhere on the site. It stands outside the Studio's
 * frame, on every page: its parts are imported one by one, to keep those pages light.
 */
export default function UploadQueue({ queue }: { queue: UploadQueueApi }) {
  const { entries, paused } = queue;
  const workspace = useDraftWorkspaceContext();
  const phases = entries.map(uploadPhase);
  const { open, setOpen, folded, setFolded } = useAttention(entries, phases);
  // A draft takes its file back on its own page, which checks it is the same one.
  const needsFiles = entries.some((entry) => entry.status === 'reselect_required' && !entry.creatorDraft);
  const picker = useFilePicker(hubUploads.file.choose, (files) => void queue.reselectFiles(files), { multiple: true });
  if (!open) return null;

  const counts = PHASES.map((phase) => ({ phase, count: phases.filter((one) => one === phase).length })).filter(({ count }) => count > 0);
  const canPause = paused || entries.some(({ status }) => ['queued', 'reserving', 'uploading', 'retry_wait'].includes(status));
  const hasFinished = phases.some((phase) => phase === 'ready' || phase === 'failed');
  const titleOf = (entry: UploadQueueViewEntry) =>
    workspace?.items.find(({ key }) => key === entry.creatorDraft?.clientDraftId)?.record.desired.title.trim() || entry.filename;
  // Any use of the list means its news was read.
  const read = () => { if (queue.selectionNotice !== null) queue.dismissSelectionNotice(); };

  return (
    <section
      aria-label={text.title}
      tabIndex={-1}
      onPointerDown={read}
      onFocus={read}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); } }}
      // Over the site's own bars, under a dialog.
      className="studio fixed bottom-[calc(1rem+var(--st-bottom-bar,0px))] right-4 z-[60] w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl bg-st-overlay shadow-st-float"
    >
      <header className="flex items-center gap-1 py-2 pl-4 pr-2">
        <h2 className="mr-auto min-w-0 truncate text-ui font-medium tabular-nums text-st-fg">
          {counts.length ? counts.map(({ phase, count }) => text[phase](count)).join(', ') : text.title}
        </h2>
        {canPause && (
          <IconButton size="sm" label={paused ? hubUploads.progress.resume : hubUploads.progress.pause} onClick={() => queue.setPaused(!paused)}>
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </IconButton>
        )}
        <IconButton size="sm" label={folded ? text.expand : text.collapse} aria-expanded={!folded} onClick={() => setFolded(!folded)}>
          {folded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </IconButton>
        <IconButton size="sm" label={text.close} onClick={() => setOpen(false)}><X aria-hidden="true" /></IconButton>
      </header>
      {picker.input}
      {!folded && (
        <div className="max-h-[min(22rem,60dvh)] overflow-y-auto overscroll-contain pb-1">
          <div className="space-y-2 px-2 empty:hidden">
            {queue.persistenceError && <Notice tone="warning">{queue.persistenceError}</Notice>}
            {queue.actionError && <Notice tone="danger">{describeUploadError(queue.actionError.code, queue.actionError.message)}</Notice>}
            {needsFiles && <Notice tone="warning" action={<Button size="sm" onClick={picker.choose}>{hubUploads.file.choose}</Button>}>{hubUploads.file.reselect}</Notice>}
          </div>
          {queue.selectionNotice && <p role="status" className="px-4 py-2 text-ui-xs text-st-fg-2">{queue.selectionNotice}</p>}
          <ul>
            {entries.map((entry) => <UploadRow key={entry.localId} entry={entry} title={titleOf(entry)} queue={queue} draftsOpen={workspace !== null} />)}
          </ul>
          {hasFinished && (
            <div className="flex justify-end px-2 py-1">
              <Button size="sm" variant="ghost" onClick={() => { read(); void queue.clearFinished(); }}>{text.clear}</Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * When the list shows itself. Closing it hides it as it stands: a new file, or an upload that
 * starts again, brings it back; one that merely finishes does not.
 */
function useAttention(entries: readonly UploadQueueViewEntry[], phases: readonly UploadPhase[]) {
  const [open, setOpen] = useState(true);
  const [folded, setFolded] = useState(false);
  const seen = useRef(new Set<string>());
  const working = useRef(new Set<string>());

  useEffect(() => {
    const now = new Set<string>();
    let news = false;
    for (const entry of entries) {
      if (!seen.current.has(entry.localId)) { seen.current.add(entry.localId); news = true; }
      const phase = uploadPhase(entry);
      if (phase !== 'uploading' && phase !== 'processing') continue;
      now.add(entry.localId);
      if (!working.current.has(entry.localId)) news = true;
    }
    working.current = now;
    if (news) { setOpen(true); setFolded(false); }
  }, [entries]);

  const settled = phases.length > 0 && phases.every((phase) => phase === 'ready' || phase === 'failed');
  const activity = phases.join();
  useEffect(() => {
    if (!settled) return undefined;
    const timer = window.setTimeout(() => setFolded(true), IDLE_COLLAPSE_MS);
    return () => window.clearTimeout(timer);
  }, [settled, activity]);

  return { open, setOpen, folded, setFolded };
}
