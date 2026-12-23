import React from 'react';
import { useAllBusinessPasses, useBusinessSources } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { SourcesResponse } from '../../../types/creatorBusiness';
import { ButtonLink, EmptyState, LoadError, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { BusinessPage, useArrival } from './BusinessPage';
import { nextStep } from './businessFormat';
import { HELP_PATH } from './businessHelp';
import { visitsGap } from './FunnelPanel';
import { NextStep, NoPass } from './NextStepPanel';
import { SourceTable } from './SourceTable';
import { TAG_LINKS_ID, TagLinks } from './TagLinks';
import { useBusinessScope, type BusinessScope } from './useBusinessScope';

const words = hubBusiness.sources;

/** The links to share, once the passes they lead to are known. */
function Links({ scope }: { scope: BusinessScope }) {
  const { data, isError, isFetching, refetch } = useAllBusinessPasses(scope.apiParams);
  useArrival(TAG_LINKS_ID, Boolean(data));
  if (!data) {
    return isError
      ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{hubBusiness.overview.passesFailed}</LoadError>
      : <Skeleton className="h-72 rounded-2xl" />;
  }
  const step = nextStep(data.items);
  return (
    <>
      {step.kind === 'draft' && <NextStep step={step} search={scope.linkSearch()} />}
      <TagLinks passes={data.items} />
    </>
  );
}

function Sources({ data, scope }: { data: SourcesResponse; scope: BusinessScope }) {
  const gap = visitsGap(data);
  return (
    <div className="space-y-3">
      {data.sources.length
        ? <SourceTable sources={data.sources} open={scope.params.get('open')} onOpen={(key) => scope.update({ open: key })} />
        : <EmptyState title={words.none} />}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-ui-sm text-st-fg-2">{gap}</p>
        <ButtonLink variant="ghost" size="sm" to={`${HELP_PATH}${scope.linkSearch()}`}>{hubBusiness.counting}</ButtonLink>
      </div>
    </div>
  );
}

/** Which places bring customers, and the links that tell them apart. */
export default function SourcesPage() {
  const scope = useBusinessScope();
  const sources = useBusinessSources(scope.apiParams, { enabled: PASSES_OPEN });
  return (
    <BusinessPage
      title={words.title}
      scope={scope}
      query={sources}
      what={words.failed}
      skeleton={<div aria-hidden="true" className="space-y-6"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>}
    >
      {(data) => (data.scope.passCount === 0 ? <NoPass /> : <><Sources data={data} scope={scope} /><Links scope={scope} /></>)}
    </BusinessPage>
  );
}
