import { useEffect, useState } from 'react';
import { hasEditorContent, plainTextToEditorHtml } from '../../../../utils/descriptionText';
import { hubVideos } from '../../../copy/hubVideos';
import type { HubVideo } from '../types';
import type { VideoChanges } from '../videoWrites';
import { thumbnailFile, thumbnailFrom, ThumbnailFileError } from './thumbnailFile';

const words = hubVideos.edit;
export const MAX_TITLE = 100;

/** An older description can be plain text: the editor would lose its line breaks. */
const asHtml = (description: string) => (/<[a-z!/][^>]*>/i.test(description) ? description : plainTextToEditorHtml(description));

/**
 * What the creator changed in a video, and only that: what was not touched follows the saved
 * video, which can change while the panel is open (its processing ends, its visibility is switched).
 */
export function useVideoForm(video: HubVideo | undefined) {
  const [typed, setTyped] = useState<Pick<VideoChanges, 'title' | 'description'>>({});
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState<string>();
  const [checked, setChecked] = useState(false);

  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  const saved = { title: video?.title ?? '', description: asHtml(video?.description ?? '') };
  const title = typed.title ?? saved.title;
  const description = typed.description ?? saved.description;

  const changes: VideoChanges = {};
  if (title.trim() !== saved.title.trim()) changes.title = title.trim();
  if (description !== saved.description) changes.description = description;
  if (image) changes.thumbnail = image.file;
  const dirty = Object.keys(changes).length > 0;

  const titleError = title.trim() ? undefined : words.nameMissing;
  // The server ignores an emptied description: the old one would come back. Only a draft can lose its own.
  const emptied = hasEditorContent(saved.description) && !hasEditorContent(description) && !video?.creator_draft_id;
  const descriptionError = emptied ? words.descriptionMissing : undefined;

  const take = async (make: Promise<File>) => {
    setImageBusy(true);
    setImageError(undefined);
    try {
      const file = await make;
      setImage({ file, url: URL.createObjectURL(file) });
    } catch (failure) {
      setImageError(words[failure instanceof ThumbnailFileError ? failure.problem : 'imageLost']);
    } finally {
      setImageBusy(false);
    }
  };

  return {
    title,
    description,
    setTitle: (next: string) => setTyped((before) => ({ ...before, title: next })),
    setDescription: (next: string) => setTyped((before) => ({ ...before, description: next })),
    /** The address of the new thumbnail, on this device. */
    newImage: image?.url,
    imageBusy,
    imageError,
    chooseImage: (file: File) => void take(thumbnailFile(file)),
    takeImage: (url: string) => void take(thumbnailFrom(url)),
    dropImage: () => { setImage(null); setImageError(undefined); },
    changes,
    dirty,
    // Said when the creator saves, then as they type.
    titleError: checked ? titleError : undefined,
    descriptionError: checked ? descriptionError : undefined,
    /** Can it be saved? If not, the fields say why from now on. */
    check: () => { setChecked(true); return !titleError && !descriptionError; },
  };
}

export type VideoForm = ReturnType<typeof useVideoForm>;
