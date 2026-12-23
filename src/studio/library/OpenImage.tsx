import React, { useEffect, useRef, useState } from 'react';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { library } from '../copy/library';
import { toast } from '../ui';
import { ImageActions } from './ImageActions';
import { type ImageId, imageTitle, type LibraryImage } from './images';
import { ImageViewer } from './ImageViewer';
import { useImage } from './useImages';
import { useOpenImage } from './useOpenImage';

const NEAR_END = 4;

export interface OpenImageProps {
  images: readonly LibraryImage[];
  /** The images in the wall, in its order: the ones before and after. */
  shown: readonly LibraryImage[];
  ready: boolean;
  renew: (id: ImageId) => void;
  remove: (id: ImageId) => Promise<void>;
  /** Reads more of the wall before the last image is reached. */
  onNearEnd?: () => void;
}

/** The image named in the address, up close. */
export function OpenImage({ images, shown, ready, renew, remove, onNearEnd }: OpenImageProps) {
  const { id, step, browse, close } = useOpenImage();
  const signedIn = useStudioAccount() !== 'anonymous';
  const deleted = useRef<ImageId | null>(null);
  const held = images.find((image) => image.id === id);
  // A shared address may name an image further than what is loaded.
  const single = useImage(ready && !held && id !== deleted.current ? id : null);
  const image = held ?? (id === null ? undefined : single.data);
  const index = shown.findIndex((entry) => entry.id === id);

  useEffect(() => {
    if (!single.isError || id === null) return;
    toast.error(library.images.gone);
    close();
  }, [single.isError, id, close]);
  useEffect(() => {
    if (index >= 0 && index >= shown.length - NEAR_END) onNearEnd?.();
  }, [index, shown.length, onNearEnd]);

  // The last image stays in place while the panel closes.
  const [last, setLast] = useState(image);
  useEffect(() => { if (image) setLast(image); }, [image]);
  const seen = image ?? last;
  if (!seen) return null;
  return (
    <ImageViewer
      open={Boolean(image)}
      title={imageTitle(seen)}
      src={seen.thumbnailUrl}
      onClose={close}
      onPrevious={index > 0 ? () => browse(shown[index - 1].id) : undefined}
      onNext={index >= 0 && index < shown.length - 1 ? () => browse(shown[index + 1].id) : undefined}
      onImageError={image && (() => renew(image.id))}
    >
      <ImageActions
        key={`${seen.id}:${step}`}
        image={seen}
        imageUrl={seen.thumbnailUrl}
        signedIn={signedIn}
        step={step}
        // An image of a project is deleted with it.
        onDelete={seen.studio ? undefined : async () => {
          deleted.current = seen.id;
          try { await remove(seen.id); } catch (error) { deleted.current = null; throw error; }
          close();
        }}
      />
    </ImageViewer>
  );
}
