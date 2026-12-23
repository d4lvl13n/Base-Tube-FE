import React, { useDeferredValue, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { library } from '../copy/library';
import { Button, ButtonLink, EmptyState, LoadError, Working } from '../ui';
import { useUrlState } from '../useUrlState';
import { filterImages, type ImageFilter, type ImageFormat, type ImageOrder, needsEveryImage } from './images';
import { ImageTile } from './ImageTile';
import { ImageTools } from './ImageTools';
import { LibraryHeader } from './LibraryHeader';
import { OpenImage } from './OpenImage';
import { useImages } from './useImages';
import { useOpenImage } from './useOpenImage';
import { EmptyLibrary, Wall, WallEnd, WallSkeleton } from './Wall';

/** Every image the account made, the latest first, and the one it looks at. */
export function ImageWall() {
  const text = library.images;
  const [search, setSearch] = useUrlState<string>('q', '');
  const [format, setFormat] = useUrlState<ImageFormat>('format', 'all', ['all', 'video', 'short']);
  const [order, setOrder] = useUrlState<ImageOrder>('order', 'newest', ['newest', 'oldest']);
  const filter = useDeferredValue(useMemo<ImageFilter>(() => ({ search, format, order }), [search, format, order]));
  const filtering = needsEveryImage(filter);
  const { images, data, error, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, refetch, renew, remove } = useImages(filtering);
  const shown = useMemo(() => (filtering ? filterImages(images, filter) : images), [images, filter, filtering]);
  const { addressOf, open } = useOpenImage();
  const [, setParams] = useSearchParams();

  // The oldest image is on the last page: the order is not right before that page is read.
  const reading = filtering && hasNextPage && !error;
  const loading = !data || (reading && (filter.order === 'oldest' || !shown.length));
  const shorts = filter.format === 'short';
  // One change of the address: three in a row would each start from the old one.
  const showAll = () => setParams({}, { replace: true });
  // Shown while loading too, so the wall does not move when the images arrive.
  const tools = data ? images.length > 0 || filtering : !error;
  const more = () => void (hasNextPage ? fetchNextPage() : refetch());
  return (
    <>
      <LibraryHeader tools={tools && <ImageTools {...{ search, format, order }} onSearch={setSearch} onFormat={setFormat} onOrder={setOrder} />} />
      {error && !data ? (
        <LoadError retrying={isFetching} onRetry={() => void refetch()} other={<ButtonLink size="sm" variant="ghost" to="/ai-thumbnails/projects">{text.openProjects}</ButtonLink>}>{text.failed}</LoadError>
      ) : loading ? (
        <WallSkeleton kind={shorts ? 'shorts' : 'images'} />
      ) : !images.length ? (
        <EmptyLibrary title={text.empty} />
      ) : (
        <>
          {filtering && <p role="status" className="sr-only">{text.found(shown.length)}</p>}
          {shown.length ? (
            <Wall kind={shorts ? 'shorts' : 'images'} label={text.list}>
              {shown.map((image) => (
                <ImageTile key={image.id} image={image} frame={shorts ? 'portrait' : 'landscape'} to={addressOf(image.id)} onOpen={open} onFailed={renew} />
              ))}
            </Wall>
          ) : (
            <EmptyState title={text.noMatch} action={<Button onClick={showAll}>{text.showAll}</Button>} />
          )}
          {reading
            ? <p className="mt-8 flex justify-center"><Working>{text.looking}</Working></p>
            : <WallEnd hasMore={hasNextPage} loading={isFetching && (isFetchingNextPage || Boolean(error))} failed={error && text.failed} onMore={more} />}
        </>
      )}
      <OpenImage {...{ images, shown, renew, remove }} ready={Boolean(data)} onNearEnd={hasNextPage && !isFetching && !error ? more : undefined} />
    </>
  );
}
