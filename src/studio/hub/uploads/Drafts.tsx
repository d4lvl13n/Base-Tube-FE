import React from 'react';
import { Plus } from 'lucide-react';
import type { DraftWorkspaceApi } from '../../../hooks/useDraftWorkspace';
import type { UploadQueueApi } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';
import { Button, LoadError, PageHeader, Skeleton } from '../../ui';
import { Destination } from './Destination';
import { DraftEditor } from './DraftEditor';
import { DraftList } from './DraftList';
import { displayTitle } from './draftStatus';
import { DropArea, DropHint, WHOLE_PAGE } from './DropArea';
import { EarlierUploads } from './EarlierUploads';
import { OneDraft } from './OneDraft';
import { PageNotices } from './PageNotices';
import { UploadProgress } from './UploadProgress';
import { EditorSkeleton, ListSkeleton } from './UploadsSkeleton';
import { useAddVideos } from './useAddVideos';
import { useDeleteDraft } from './useDeleteDraft';
import { useDraftStates } from './useDraftStates';
import { useFileDrop } from './useFileDrop';
import { useFilePicker } from './useFilePicker';
import { useOpenDraft } from './useOpenDraft';
import { usePublishedNews } from './usePublishedNews';
import { useSideBySide } from './useSideBySide';

interface DraftsProps {
  workspace: DraftWorkspaceApi;
  queue: UploadQueueApi;
  /** Where new videos go. Null while no channel is known: nothing can be added. */
  channelId: number | null;
}

/** The drafts, and the open one: beside the list when there is room, in its place when there is not. */
export function Drafts({ workspace, queue, channelId }: DraftsProps) {
  const { items, hydrated } = workspace;
  const beside = useSideBySide();
  const place = useOpenDraft(workspace);
  const states = useDraftStates(items, queue);
  const deletion = useDeleteDraft(workspace);
  usePublishedNews(items);

  const { draft, opening, missing } = place;
  const inPlace = draft !== null || opening || missing;
  const adding = useAddVideos(workspace, channelId, (keys) => {
    // The first one opens, unless it would hide the others or take the place of a draft being filled in.
    if ((!inPlace || missing) && (beside || keys.length === 1)) place.openFresh(keys[0]);
  });
  const addPicker = useFilePicker(hubUploads.title, (files) => void adding.add(files), { multiple: true });
  const waitingPicker = useFilePicker(hubUploads.waiting.choose(workspace.waitingForFile.length), (files) => void adding.resume(files), { multiple: true });
  const over = useFileDrop((files) => void adding.add(files), channelId !== null);

  const earlier = queue.entries.filter(({ creatorDraft }) => !creatorDraft);
  const uploading = items.filter(({ key }) => states.get(key)?.transferring).length;
  const saved = !workspace.atRisk && items.some(({ entry }) => entry) && items.every(({ entry, record }) => !entry || !!record.server?.transferConfirmed);
  const asksSignIn = !!draft && (states.get(draft.key)?.action === 'sign_in' || draft.runtime.save === 'auth_required');

  const always = (
    <>
      {addPicker.input}
      {waitingPicker.input}
      {over && <DropHint />}
      <p role="status" className="sr-only">{adding.spoken}</p>
      {deletion.dialog}
    </>
  );
  const notices = <PageNotices workspace={workspace} queue={queue} files={adding.refusedFiles} onDismissFiles={adding.dismiss} onChooseWaiting={waitingPicker.choose} openKey={draft?.key} openAsksSignIn={asksSignIn} />;
  const editor = draft ? <DraftEditor key={draft.key} draft={draft} workspace={workspace} technical={states.get(draft.key)!} onDelete={() => deletion.ask(draft)} />
    : opening ? <EditorSkeleton />
    : <LoadError onRetry={place.retry}>{hubUploads.notices.draftGone}</LoadError>;

  if (items.length === 0 && earlier.length === 0 && !inPlace) {
    const start = hydrated ? channelId !== null && <DropArea whole onChoose={addPicker.choose} /> : <Skeleton className={`rounded-2xl ${WHOLE_PAGE}`} />;
    return <>{always}<PageHeader title={hubUploads.title} />{notices}{start}</>;
  }
  if (inPlace && !beside) {
    return (
      <>
        {always}
        <OneDraft title={draft ? displayTitle(draft) : hubUploads.title} items={items} current={draft} onOpen={place.open} onClose={place.close}>{notices}{editor}</OneDraft>
      </>
    );
  }

  const list = !hydrated && items.length === 0 ? <ListSkeleton /> : (
    <>
      <UploadProgress uploading={uploading} saved={saved} queue={queue} />
      <DraftList workspace={workspace} states={states} openKey={draft?.key} onOpen={place.open} onDelete={deletion.ask} />
      <EarlierUploads entries={earlier} queue={queue} />
    </>
  );
  // The drop area has its own button: one of them is enough.
  const canAddHere = channelId !== null && (inPlace || !beside);
  return (
    <>
      {always}
      <PageHeader title={hubUploads.title} actions={canAddHere && <><Destination /><Button variant={inPlace ? 'secondary' : 'primary'} onClick={addPicker.choose}><Plus aria-hidden="true" />{hubUploads.title}</Button></>} />
      {notices}
      {beside ? (
        <div className="grid grid-cols-[18rem_minmax(0,1fr)] items-start gap-x-8">
          <div className="sticky top-6 -mx-2 max-h-[calc(var(--st-page-height)-1.5rem)] overflow-y-auto overscroll-contain px-2 pb-6">{list}</div>
          {inPlace ? editor : channelId !== null && <DropArea whole={false} onChoose={addPicker.choose} />}
        </div>
      ) : list}
    </>
  );
}
