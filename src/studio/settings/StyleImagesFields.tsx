import React from 'react';
import { Image as ImageIcon, Shapes, UserRound } from 'lucide-react';
import { useSavedLooks } from '../brief/LookPicker';
import { channelStyles as text } from '../copy/settings';
import { Button, cn, Notice, Thumb } from '../ui';
import { ImageTile } from './ImageTile';
import type { StyleImage, StyleImages } from './useStyleImages';

const TILES: Record<StyleImage, { label: string; action: string; icon: React.ReactNode }> = {
  style: { label: text.look, action: text.lookAction, icon: <ImageIcon aria-hidden="true" /> },
  face: { label: text.face, action: text.faceAction, icon: <UserRound aria-hidden="true" /> },
  logo: { label: text.logo, action: text.logoAction, icon: <Shapes aria-hidden="true" /> },
};

export interface StyleImagesFieldsProps {
  images: StyleImages;
  disabled: boolean;
  /** One column, beside a project. */
  narrow: boolean;
  /** What can be done with the look. */
  underLook?: React.ReactNode;
}

/** The images that make a channel style: the look it copies, large, then the face and the logo. */
export function StyleImagesFields({ images, disabled, narrow, underLook }: StyleImagesFieldsProps) {
  const looks = useSavedLooks();
  const tile = (kind: StyleImage) => ({
    ...TILES[kind],
    ...images.image(kind),
    disabled,
    removeLabel: text.removeImage(TILES[kind].label),
    onFile: (file: File) => images.choose(kind, file),
    onRemove: () => images.remove(kind),
  });
  const look = tile('style');
  const face = tile('face');
  const logo = tile('logo');
  const small = { className: 'flex-1', frameClassName: cn('aspect-[4/3]', !narrow && 'sm:aspect-auto sm:flex-1') };
  const pickable = !look.filled && !look.busy && Boolean(looks.data?.length);
  return (
    <div className="space-y-3">
      <div className={cn('grid gap-3', !narrow && 'sm:grid-cols-[minmax(0,1fr)_auto]')}>
        <ImageTile {...look} info={text.lookInfo} frameClassName="aspect-video" />
        {(pickable || underLook) && (
          // Right under the look where it is one column; under all three where the others stand beside it.
          <div className={cn('min-w-0 space-y-3 empty:hidden', !narrow && 'sm:order-last sm:col-span-2')}>
            {underLook}
            {pickable && (
              <div role="group" aria-label={text.savedLooks} className="flex items-center gap-3">
                <span className="shrink-0 text-ui-sm text-st-fg-2">{text.savedLooks}</span>
                <div className="st-scroll-x flex min-w-0 gap-2 p-1">
                  {looks.data!.map((saved) => (
                    <button key={saved.id} type="button" disabled={disabled} aria-label={text.pickLook(saved.name)} title={saved.name} onClick={() => images.useLook(saved.id)} className="w-16 shrink-0 rounded-md transition-[filter] duration-150 hover:brightness-110">
                      <Thumb src={saved.imageUrl} alt="" className="rounded-md" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className={cn('grid grid-cols-2 gap-3', !narrow && 'sm:flex sm:w-36 sm:flex-col')}>
          <ImageTile {...face} {...small} />
          <ImageTile {...logo} {...small} fit="contain" />
        </div>
      </div>
      {!(face.filled && logo.filled) && (
        <Button size="sm" variant="ghost" className="-ml-2.5" loading={images.importing} disabled={disabled} onClick={images.importSaved}>{text.import}</Button>
      )}
      {images.error && <Notice tone="danger">{images.error}</Notice>}
      {images.notes.map((note) => <Notice key={note} role="status">{note}</Notice>)}
    </div>
  );
}
