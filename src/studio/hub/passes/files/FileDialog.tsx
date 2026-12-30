import React, { useState } from 'react';
import { useAddPassLink, useEditPassFile } from '../../../../hooks/usePassSpaceCreator';
import { SPACE_LIMITS, type CreatorFile, type EditFileRequest } from '../../../../types/passSpace';
import { common } from '../../../copy/common';
import { hubPassSpace } from '../../../copy/hubPassSpace';
import { fileSize } from '../../../fileSize';
import { Button, Dialog, Field, Input, Notice, Select, Textarea } from '../../../ui';
import { hubError } from '../../hubError';

const words = hubPassSpace.files;

export interface VideoChoice { id: string; title: string }

const isLink = (text: string) => {
  try {
    return new URL(text).protocol === 'https:';
  } catch {
    return false;
  }
};

/** The title of a file and what it is about, where a link leads, the video they go with. Without `file`, a new link. Mount it to open it. */
export function FileDialog({ passId, file, videos, onClose }: { passId: string; file?: CreatorFile; videos: readonly VideoChoice[]; onClose: () => void }) {
  const link = !file || file.kind === 'link';
  const [url, setUrl] = useState(file?.url ?? '');
  const [name, setName] = useState(file?.name ?? '');
  const [description, setDescription] = useState(file?.description ?? '');
  const [videoId, setVideoId] = useState(file?.videoId ?? '');
  const [checked, setChecked] = useState(false);
  const add = useAddPassLink(passId);
  const edit = useEditPassFile(passId);
  const { isPending: busy, error } = file ? edit : add;

  const noName = !name.trim();
  const badLink = link && !isLink(url.trim());
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (noName || badLink || busy) return;
    try {
      if (!file) await add.mutateAsync({ name: name.trim(), description: description.trim() || null, url: url.trim(), videoId: videoId || null });
      else {
        const changes: EditFileRequest = {
          ...(name.trim() !== file.name && { name: name.trim() }),
          ...(description.trim() !== (file.description ?? '') && { description: description.trim() || null }),
          ...(videoId !== (file.videoId ?? '') && { videoId: videoId || null }),
          ...(link && url.trim() !== file.url && { url: url.trim() }),
        };
        if (Object.keys(changes).length) await edit.mutateAsync({ fileId: file.id, changes });
      }
      onClose();
    } catch {
      // The dialog says why.
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      locked={busy}
      title={!file ? words.addLink : link ? words.form.editLink : words.form.editFile}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>{common.cancel}</Button>
          <Button variant="solid" type="submit" form="pass-file" loading={busy}>{!file ? words.addLink : link ? words.form.saveLink : words.form.saveFile}</Button>
        </>
      }
    >
      <form id="pass-file" noValidate className="space-y-4" onSubmit={(event) => void save(event)}>
        {error && <Notice tone="danger">{hubError(error, words.form.failed)}</Notice>}
        {file?.fileName && <p className="break-words text-ui-sm tabular-nums text-st-fg-2">{words.form.file(file.fileName, fileSize(file.sizeBytes ?? 0))}</p>}
        {link && (
          <Field label={words.form.link} error={checked && badLink && words.form.badLink}>
            <Input type="url" inputMode="url" autoComplete="off" spellCheck={false} maxLength={SPACE_LIMITS.linkLength} value={url} onChange={(event) => setUrl(event.target.value)} />
          </Field>
        )}
        <Field label={words.form.name} error={checked && noName && words.form.needsName}>
          <Input autoComplete="off" maxLength={SPACE_LIMITS.fileNameLength} value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label={words.form.description}>
          <Textarea rows={3} maxLength={SPACE_LIMITS.fileDescriptionLength} value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        {videos.length > 0 && (
          <Field label={words.form.video}>
            <Select value={videoId} onChange={(event) => setVideoId(event.target.value)}>
              <option value="">{words.form.noVideo}</option>
              {videos.map((video) => <option key={video.id} value={video.id}>{video.title}</option>)}
            </Select>
          </Field>
        )}
      </form>
    </Dialog>
  );
}
