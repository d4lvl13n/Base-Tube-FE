import React, { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useArrange, useOrderPassFiles, usePassFiles, useRemovePassFile } from '../../../../hooks/usePassSpaceCreator';
import { cancelPassUpload, clearUnfinished, retryPassFile, sendPassFiles, usePassUploads } from '../../../../lib/uploads/passFileUploads';
import type { CreatorFile } from '../../../../types/passSpace';
import { hubPassSpace } from '../../../copy/hubPassSpace';
import { Button, ConfirmDialog, EmptyState, InfoTip, LoadError, Notice, Panel, Skeleton, toast } from '../../../ui';
import { hubError } from '../../hubError';
import { DropHint } from '../../uploads/DropArea';
import { useFileDrop } from '../../uploads/useFileDrop';
import { useFilePicker } from '../../uploads/useFilePicker';
import { orderRefusal, placeOf } from '../order';
import { FileDialog, type VideoChoice } from './FileDialog';
import { FileRow, NewFileRow } from './FileRow';
import { checkFiles, nearlyFull, type NewFiles } from './newFiles';
import { TitleFiles } from './TitleFiles';

const words = hubPassSpace.files;

/** What comes with the videos of a pass: files, sent straight to storage, and links. */
export function PassFiles({ passId, videos }: { passId: string; videos: readonly VideoChoice[] }) {
  const client = useQueryClient();
  const list = usePassFiles(passId);
  const uploads = usePassUploads(passId);
  const { mutateAsync: remove } = useRemovePassFile(passId);
  const { mutateAsync: saveOrder } = useOrderPassFiles(passId);
  const [refused, setRefused] = useState<string[]>([]);
  /** Read aloud: where the file that was moved is now. */
  const [moved, setMoved] = useState('');
  const [editing, setEditing] = useState<CreatorFile | 'link'>();
  /** Chosen, and waiting for their titles. */
  const [chosenFiles, setChosenFiles] = useState<NewFiles['accepted']>([]);
  const [removing, setRemoving] = useState<CreatorFile>();
  const target = useRef<CreatorFile>();

  const { data } = list;
  const { arranged: files, move } = useArrange(data?.files ?? [], ({ id }) => id, saveOrder, (error) => { setMoved(''); toast.error(orderRefusal(error)); });
  const uploadOf = (file: CreatorFile) => uploads.find(({ fileId }) => fileId === file.id);
  const unlisted = uploads.filter(({ fileId }) => !files.some(({ id }) => id === fileId));

  const choose = (chosen: File[], replacing?: CreatorFile) => {
    if (!data) return;
    const waiting = uploads.filter(({ fileId, state }) => !fileId && state !== 'failed').map(({ file }) => file);
    const checked = checkFiles(replacing ? chosen.slice(0, 1) : chosen, data, waiting, replacing);
    setRefused(checked.refused);
    if (!replacing) setChosenFiles(checked.accepted);
    else if (checked.accepted.length) sendPassFiles(client, passId, checked.accepted, replacing.id);
  };
  const accept = data?.limits.extensions.map((extension) => `.${extension}`).join(',');
  const picker = useFilePicker(words.choose, (chosen) => choose(chosen), { multiple: true, accept });
  const replacer = useFilePicker(words.chooseNew, (chosen) => choose(chosen, target.current), { accept });
  const over = useFileDrop((chosen) => choose(chosen), Boolean(data) && !editing && !removing && !chosenFiles.length);

  const onMove = (file: CreatorFile, by: -1 | 1) => { move(file.id, by); setMoved(placeOf(file.name, files.indexOf(file) + by, files.length)); };
  const stopped = (work: Promise<unknown>) => { work.catch((error) => { toast.error(hubError(error, words.upload.cancelFailed)); }); };

  const space = data && nearlyFull(data);
  const empty = data && !files.length && !uploads.length;
  const buttons = (
    <>
      <Button size="sm" variant="ghost" onClick={() => setEditing('link')}>{words.addLink}</Button>
      <Button size="sm" onClick={picker.choose}>{words.add}</Button>
    </>
  );
  return (
    <Panel
      title={
        <span className="flex items-center gap-1.5">
          {words.title}
          {data && (
            <InfoTip label={words.title}>
              <span className="flex flex-col gap-2">
                <span>{words.info.kinds(data.limits.bytesPerFile)}</span>
                <span>{words.info.room(data.limits.items, data.limits.bytesPerPass)}</span>
                <span>{words.info.title}</span>
                <span>{words.info.promise}</span>
              </span>
            </InfoTip>
          )}
        </span>
      }
      actions={data && !empty && <div className="flex items-center gap-2">{buttons}</div>}
    >
      {picker.input}
      {replacer.input}
      {over && <DropHint>{words.drop}</DropHint>}
      {refused.length > 0 && !chosenFiles.length && (
        <Notice tone="danger" className="mb-4">
          {refused.map((line, index) => <p key={index}>{line}</p>)}
        </Notice>
      )}
      {!data ? (list.isError
        ? <LoadError retrying={list.isFetching} onRetry={() => void list.refetch()}>{words.failed}</LoadError>
        : <Skeleton className="h-14 w-full" />)
        : empty ? <EmptyState className="py-10" title={words.empty} action={buttons} /> : (
          <>
            <ul aria-label={words.label}>
              {files.map((file, index) => {
                const upload = uploadOf(file);
                return (
                  <FileRow
                    key={file.id}
                    file={file}
                    upload={upload}
                    video={videos.find(({ id }) => id === file.videoId)?.title}
                    first={index === 0}
                    last={index === files.length - 1}
                    onEdit={() => setEditing(file)}
                    onReplace={() => { target.current = file; replacer.choose(); }}
                    onRemove={() => setRemoving(file)}
                    onMove={(by) => onMove(file, by)}
                    onRetry={() => { if (upload) retryPassFile(upload.id); }}
                    onCancel={() => { if (upload) stopped(cancelPassUpload(upload.id)); }}
                    onClear={() => stopped(clearUnfinished(client, passId, file.id, file.replacement !== null))}
                  />
                );
              })}
              {unlisted.map((upload) => <NewFileRow key={upload.id} upload={upload} onRetry={() => retryPassFile(upload.id)} onCancel={() => stopped(cancelPassUpload(upload.id))} />)}
            </ul>
            {space && <p className="mt-3 text-ui-sm tabular-nums text-st-fg-2">{space}</p>}
          </>
        )}
      <p role="status" className="sr-only">{moved}</p>

      {editing && <FileDialog passId={passId} file={editing === 'link' ? undefined : editing} videos={videos} onClose={() => setEditing(undefined)} />}
      {chosenFiles.length > 0 && <TitleFiles files={chosenFiles} refused={refused} onAdd={(files) => sendPassFiles(client, passId, files)} onClose={() => setChosenFiles([])} />}
      {removing && (
        <ConfirmDialog
          open
          onOpenChange={(open) => { if (!open) setRemoving(undefined); }}
          title={words.removal.title(removing.name)}
          action={removing.kind === 'link' ? words.removal.link : words.removal.file}
          onConfirm={() => remove(removing.id).then(() => { toast.success(words.removal.done); })}
          failed={(error) => hubError(error, words.removal.failed)}
        />
      )}
    </Panel>
  );
}
