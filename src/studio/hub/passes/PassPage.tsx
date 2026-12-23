import React, { useEffect, useMemo } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowLeft, Link2 } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import { useBusinessPass } from '../../../hooks/useCreatorBusiness';
import { usePassDetails } from '../../../hooks/usePass';
import type { PassDetailResponse } from '../../../types/creatorBusiness';
import type { Pass } from '../../../types/pass';
import { plainApiError } from '../../../utils/plainApiError';
import { hubPasses } from '../../copy/hubPasses';
import { PageArea } from '../../shell/AppFrame';
import { Button, buttonClass, ButtonLink, EmptyState, LoadError, Page, PageHeader, Skeleton, Thumb } from '../../ui';
import { SalesOffNotice } from '../business/shared';
import { periodParams, useBusinessScope, type BusinessScope } from '../business/useBusinessScope';
import { PASSES_OPEN } from '../nav';
import { PassDescription } from './PassDescription';
import { draftHref, isPublished, passImage, publicPassPath, publicPassUrl } from './passHelpers';
import { PassSales } from './PassSales';
import { passState } from './passState';
import { PassTerms } from './PassTerms';
import { SaleControlButton } from './SaleControls';
import { SaleNotice } from './SaleNotice';
import { useCopyLink } from './useCopyLink';
import { PassVideos, VIDEOS_ID } from './videos/PassVideos';

const words = hubPasses.page;

/** One pass: whether it sells, what it earned, its videos, what it promises. The chosen days live in the address. */
export default function PassPage() {
  const { id } = useParams<{ id: string }>();
  const scope = useBusinessScope();
  const { data: pass, error, isFetching, refetch } = usePassDetails(id);
  const period = useMemo(() => periodParams(scope.period), [scope.period]);
  // Asked at the same time as the pass. An old address may hold its short name: the pass then says its id.
  const query = useBusinessPass(PASSES_OPEN ? pass?.id ?? id : undefined, period);

  const all = `/creator-hub/passes${scope.linkSearch()}`;
  const missing = Boolean(error) && plainApiError(error).status === 404;
  return (
    <PageArea>
      <Page>
        <ButtonLink variant="ghost" size="sm" className="-ml-2.5 mb-3" to={all}><ArrowLeft aria-hidden="true" />{hubPasses.title}</ButtonLink>
        {pass ? <PassContent pass={pass} scope={scope} query={query} />
          : missing ? <EmptyState heading="h1" title={words.notFound} action={<ButtonLink to={all}>{hubPasses.list.showAll}</ButtonLink>} />
          : error ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
          : <PassSkeleton />}
      </Page>
    </PageArea>
  );
}

function PassContent({ pass, scope, query }: { pass: Pass; scope: BusinessScope; query: UseQueryResult<PassDetailResponse, unknown> }) {
  // While another pass loads, the answer kept on screen is still the last one's.
  const sales = query.data?.pass.passId === pass.id ? query.data : undefined;
  const published = isPublished(pass);
  const sells = published && PASSES_OPEN;
  const state = passState(pass, sales?.pass);
  const copyLink = useCopyLink(publicPassUrl(pass));
  useVideosLink(!sells || Boolean(sales) || query.isError);

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-4"><Thumb eager src={passImage(pass)} alt="" className="w-24 shrink-0 sm:w-36" /><span className="min-w-0 break-words">{pass.title || hubPasses.untitled}</span></span>}
        actions={
          <>
            {published ? <SaleControlButton pass={sales?.pass} /> : <ButtonLink variant="primary" to={draftHref(pass)}>{hubPasses.finish}</ButtonLink>}
            <Button onClick={copyLink}><Link2 aria-hidden="true" />{words.copyLink}</Button>
            <a href={publicPassPath(pass)} target="_blank" rel="noopener noreferrer" className={buttonClass()}>{published ? hubPasses.openPage : hubPasses.previewPage}</a>
          </>
        }
      />
      <div className="space-y-8">
        {sales && !sales.salesEnabled ? <SalesOffNotice reason={sales.salesDisabledReason} /> : <SaleNotice state={state} pass={sales?.pass} />}
        {sells && <PassSales passId={pass.id} scope={scope} query={query} sales={sales} />}
        <PassVideos pass={pass} channelId={sells ? sales?.pass.channelId : undefined} stats={published ? sales?.videos : undefined} />
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <PassTerms pass={pass} price={sales?.pass.price} />
          <PassDescription pass={pass} />
        </div>
      </div>
    </>
  );
}

/** A link to the videos goes there once what stands above them has its height; again when it is pressed again. */
function useVideosLink(ready: boolean) {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (ready && hash === `#${VIDEOS_ID}`) document.getElementById(VIDEOS_ID)?.scrollIntoView?.({ block: 'start' });
  }, [ready, hash, key]);
}

const PassSkeleton = () => (
  <div aria-busy="true">
    <div className="mb-6 flex items-center gap-4"><Skeleton className="aspect-video w-24 sm:w-36" /><Skeleton className="h-7 w-56" /></div>
    <Skeleton className="h-96 w-full rounded-2xl" />
  </div>
);
