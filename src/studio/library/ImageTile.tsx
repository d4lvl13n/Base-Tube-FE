import React from 'react';
import { Download, Ellipsis, ScanSearch, Share2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { downloadGalleryThumbnail } from '../../api/galleryThumbnails';
import { library } from '../copy/library';
import { cn, IconButton, Menu, MenuItem, MenuLink, MenuSeparator, type ThumbShape, toast } from '../ui';
import { type ImageId, imageShape, imageTitle, ownWords, type LibraryImage } from './images';
import { useDownload } from './useDownload';
import type { ImageStep } from './useOpenImage';
import { WallThumb } from './Wall';

export interface ImageTileProps {
  image: LibraryImage;
  frame: ThumbShape;
  /** The address of the image up close. */
  to: string;
  onOpen: (id: ImageId, step?: ImageStep) => void;
  onFailed: (id: ImageId) => void;
}

const onImage = 'bg-black/70 text-white hover:bg-black';

/** An image in the wall: all of it opens it. The shortcuts wait for a pointer or the keyboard; a finger opens the image. */
export const ImageTile = React.memo(function ImageTile({ image, frame, to, onOpen, onFailed }: ImageTileProps) {
  const title = imageTitle(image);
  const text = library.images;
  const { status, start } = useDownload();
  const download = () => void start(() => downloadGalleryThumbnail(image.id, image.title || ownWords(image)).catch(() => { toast.error(library.image.downloadFailed); throw new Error(); }));
  return (
    <li className="group relative">
      <Link to={to} state={{ fromWall: true }} preventScrollReset className="block rounded-lg">
        <WallThumb src={image.thumbnailUrl} alt={title} shape={imageShape(image.size)} frame={frame} onError={() => onFailed(image.id)} />
      </Link>
      <div className={cn('absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 has-[[data-state=open]]:opacity-100 coarse:hidden')}>
        <IconButton size="sm" tooltip={false} className={onImage} label={text.download(title)} loading={status === 'busy'} onClick={download}><Download aria-hidden="true" /></IconButton>
        <Menu
          label={text.actions(title)}
          trigger={<IconButton size="sm" tooltip={false} className={onImage} label={text.actions(title)}><Ellipsis aria-hidden="true" /></IconButton>}
        >
          {/* A project's image is private: it has no share link, and it is deleted with its project. */}
          {image.shareUrl && <MenuItem icon={<Share2 aria-hidden="true" />} onSelect={() => onOpen(image.id, 'share')}>{library.image.share}</MenuItem>}
          <MenuLink icon={<ScanSearch aria-hidden="true" />} to={`/ai-thumbnails/audit?url=${encodeURIComponent(image.thumbnailUrl)}`}>{library.image.audit}</MenuLink>
          {!image.studio && (
            <>
              <MenuSeparator />
              <MenuItem tone="danger" icon={<Trash2 aria-hidden="true" />} onSelect={() => onOpen(image.id, 'delete')}>{library.image.delete}</MenuItem>
            </>
          )}
        </Menu>
      </div>
    </li>
  );
});
