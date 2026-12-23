import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useContentReady } from '../../../performance/useContentReady';
import { videoQueryOptions } from '../../../queries/publicContent';
import { site } from '../../copy/site';
import { watch } from '../../copy/watch';
import { ButtonLink, EmptyState, LoadError, Skeleton } from '../../ui';
import { usePageTitle } from '../../usePageTitle';
import { useViewport } from '../../useViewport';
import { DISCOVER } from '../nav';
import { Dock } from '../Dock';
import { Stage } from './Stage';

/** A video on its stage: it has the whole window, and everything else floats over it or rises from under it. */
export default function WatchPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: video, error, isPending, isFetching, refetch } = useQuery({ ...videoQueryOptions(id), enabled: Boolean(id) });
  usePageTitle(video?.title, site.product);
  useContentReady('video_content_ready', Boolean(video));
  if (video) return <Stage key={video.id} video={video} />;
  const missing = (error as { response?: { status?: number } } | null)?.response?.status === 404;
  return (
    <EmptyStage>
      {isPending ? <div aria-hidden="true" className="absolute bottom-24 left-6 space-y-4"><Skeleton className="h-8 w-[min(28rem,70vw)]" /><Skeleton className="h-9 w-52" /></div>
        : missing ? <EmptyState heading="h1" title={watch.missing} action={<ButtonLink variant="solid" to={DISCOVER}>{watch.discover}</ButtonLink>} />
          : <LoadError className="mx-4 w-full max-w-md" retrying={isFetching} onRetry={() => void refetch()}>{watch.failed}</LoadError>}
    </EmptyStage>
  );
}

function EmptyStage({ children }: { children: React.ReactNode }) {
  const phone = useViewport() === 'phone';
  return (
    <div className="relative grid h-[var(--st-page-height)] place-items-center bg-st-well">
      {!phone && <Dock className="absolute left-1/2 top-4 -translate-x-1/2" />}
      {children}
    </div>
  );
}
