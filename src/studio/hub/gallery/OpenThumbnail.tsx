import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ThumbnailItem } from '../../../types/thumbnail';
import { hubGallery as words } from '../../copy/hubGallery';
import { DownloadButton } from '../../library/DownloadButton';
import { ImageViewer } from '../../library/ImageViewer';
import { useDownload } from '../../library/useDownload';
import { CopyField, LoadError, Notice, Row, Rows, Skeleton, toast } from '../../ui';
import { downloadThumbnail } from './downloadThumbnail';
import { useThumbnail } from './useGallery';
import { thumbnailLink, useOpenThumbnail } from './useOpenThumbnail';

export const thumbnailName = ({ channelHandle }: ThumbnailItem) => (channelHandle ? words.by(channelHandle) : words.thumbnail);

export interface OpenThumbnailProps {
  /** The wall, in its order: the ones before and after. */
  thumbnails: readonly ThumbnailItem[];
  /** The wall is on its way: it may hold the one named. */
  loading: boolean;
  onImageError: (id: string) => void;
}

/** The thumbnail named in the address, up close. */
export function OpenThumbnail({ thumbnails, loading, onImageError }: OpenThumbnailProps) {
  const { id, browse, close } = useOpenThumbnail();
  const details = useThumbnail(id);
  // A shared link may name a thumbnail further than what is loaded, or by its old number.
  const image = thumbnails.find((entry) => entry.id === id) ?? (id === null ? undefined : details.data);
  const index = image ? thumbnails.findIndex((entry) => entry.id === image.id) : -1;

  const lost = details.isError && !image && !loading;
  useEffect(() => {
    if (!lost) return;
    toast.error(words.gone);
    close();
  }, [lost, close]);

  // The last thumbnail stays in place while the window closes.
  const [last, setLast] = useState(image);
  useEffect(() => { if (image) setLast(image); }, [image]);
  const seen = image ?? last;
  if (!seen) return null;
  return (
    <ImageViewer
      open={Boolean(image)}
      title={thumbnailName(seen)}
      src={seen.thumbnailUrl}
      onClose={close}
      onPrevious={index > 0 ? () => browse(thumbnails[index - 1].id) : undefined}
      onNext={index >= 0 && index < thumbnails.length - 1 ? () => browse(thumbnails[index + 1].id) : undefined}
      onImageError={() => onImageError(seen.id)}
    >
      <div key={seen.id} className="space-y-5">
        <Take id={seen.id} />
        {details.isError
          ? <LoadError retrying={details.isFetching} onRetry={() => void details.refetch()}>{words.makerFailed}</LoadError>
          : <Origin details={details.data} />}
      </div>
    </ImageViewer>
  );
}

/** The file, or the link. */
function Take({ id }: { id: string }) {
  const { status, failure, start } = useDownload();
  return (
    <div className="space-y-4">
      <DownloadButton status={status} onClick={() => void start(() => downloadThumbnail(id))} />
      {Boolean(failure) && <Notice tone="danger">{words.downloadFailed}</Notice>}
      <CopyField label={words.link} value={thumbnailLink(id)} />
    </div>
  );
}

const linkClass = 'rounded-sm underline underline-offset-2 transition-colors duration-150 hover:text-white';

/** Who made it, and the video it was used for. */
function Origin({ details }: { details: ThumbnailItem | undefined }) {
  if (!details) return <Skeleton className="h-5 w-full" />;
  const { username, channelHandle, usedInVideoId } = details;
  const maker = username || channelHandle;
  if (!maker && !usedInVideoId) return null;
  return (
    <Rows>
      {maker && <Row label={words.maker}>{channelHandle ? <Link to={`/channel/${encodeURIComponent(channelHandle)}`} className={linkClass}>{maker}</Link> : maker}</Row>}
      {usedInVideoId && <Row label={words.usedFor}><Link to={`/video/${usedInVideoId}`} className={linkClass}>{words.watch}</Link></Row>}
    </Rows>
  );
}
