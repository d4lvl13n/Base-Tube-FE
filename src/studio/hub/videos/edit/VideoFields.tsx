import React from 'react';
import { hubAssist } from '../../../copy/hubAssist';
import { hubVideos } from '../../../copy/hubVideos';
import { Button, Field, ImageField, Input, RichTextField } from '../../../ui';
import { THUMBNAIL_TYPES } from './thumbnailFile';
import { MAX_TITLE, type VideoForm } from './useVideoForm';

const words = hubVideos.edit;
/** The room left is said only when it runs out. */
const NEAR_END = MAX_TITLE - 15;

export interface VideoFieldsProps {
  form: VideoForm;
  busy: boolean;
  /** The thumbnail of a video made from a draft is chosen in the draft. */
  withThumbnail: boolean;
  onWrite: () => void;
  onCreate: () => void;
}

export function VideoFields({ form, busy, withThumbnail, onWrite, onCreate }: VideoFieldsProps) {
  const { title } = form;
  return (
    <div className="space-y-5">
      <Field label={words.name} error={form.titleError} aside={title.length >= NEAR_END && `${title.length} / ${MAX_TITLE}`}>
        <Input value={title} maxLength={MAX_TITLE} disabled={busy} onChange={({ target }) => form.setTitle(target.value)} />
      </Field>
      <RichTextField
        label={words.description}
        value={form.description}
        onChange={form.setDescription}
        placeholder={words.descriptionPlaceholder}
        error={form.descriptionError}
        disabled={busy}
        action={<Button size="sm" variant="ghost" disabled={busy} onClick={onWrite}>{hubAssist.write.open}</Button>}
      />
      {withThumbnail && (
        <div className="flex flex-wrap items-end gap-3">
          <ImageField
            className="min-w-52 flex-1"
            label={words.thumbnail}
            action={words.chooseImage}
            accept={THUMBNAIL_TYPES}
            name={form.newImage && words.chosenImage}
            preview={form.newImage && <img src={form.newImage} alt="" />}
            removeLabel={words.dropImage}
            onFile={form.chooseImage}
            onRemove={form.dropImage}
            busy={form.imageBusy}
            disabled={busy}
            error={form.imageError}
          />
          <Button className="mb-3.5" disabled={busy || form.imageBusy} onClick={onCreate}>{hubAssist.thumbnail.open}</Button>
        </div>
      )}
    </div>
  );
}
