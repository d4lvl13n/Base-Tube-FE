import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { hubGallery as words } from '../../copy/hubGallery';
import { WallEnd, WallSkeleton } from '../../library/Wall';
import { PageArea } from '../../shell/AppFrame';
import { Button, ButtonLink, EmptyState, LoadError, Page, PageHeader } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { GalleryTools, ORDERS, USES } from './GalleryTools';
import { GalleryWall } from './GalleryWall';
import { OpenThumbnail } from './OpenThumbnail';
import { useGallery, type GalleryOrder, type GalleryUse } from './useGallery';
import { useOpenThumbnail } from './useOpenThumbnail';

/** Thumbnails creators made with Base.Tube, open to everyone. A shared link opens it on one of them. */
export default function GalleryPage() {
  const [search, setSearch] = useUrlState<string>('q', '');
  const [use, setUse] = useUrlState<GalleryUse>('show', 'all', USES);
  const [order, setOrder] = useUrlState<GalleryOrder>('order', 'newest', ORDERS);
  const [, setParams] = useSearchParams();
  const { thumbnails, hasMore, isLoading, isError, isFetching, isFetchingNextPage, more, refetch, renew } = useGallery({ search, use, order });
  const { addressOf } = useOpenThumbnail();
  const filtering = Boolean(search.trim()) || use !== 'all';
  return (
    <PageArea>
      <Page>
        <PageHeader
          title={words.title}
          actions={<ButtonLink to="/ai-thumbnails/generate" variant="primary">{words.create}</ButtonLink>}
          tabs={<GalleryTools {...{ search, use, order }} onSearch={setSearch} onUse={setUse} onOrder={setOrder} />}
        />
        {thumbnails.length > 0 ? (
          <>
            <GalleryWall
              thumbnails={thumbnails}
              addressOf={addressOf}
              onImageError={renew}
              stale={isLoading}
              onNearEnd={hasMore && !isFetching && !isError ? more : undefined}
            />
            <WallEnd hasMore={hasMore} loading={isFetchingNextPage || (isError && isFetching)} failed={isError ? words.failed : null} onMore={more} />
          </>
        ) : isLoading ? <WallSkeleton kind="images" />
          : isError ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
          : filtering ? <EmptyState title={words.noMatch} action={<Button onClick={() => setParams({}, { replace: true })}>{words.showAll}</Button>} />
          : <EmptyState title={words.empty} />}
      </Page>
      <OpenThumbnail thumbnails={thumbnails} loading={isLoading} onImageError={renew} />
    </PageArea>
  );
}
