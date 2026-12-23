import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useBusinessOverview } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import { PageArea } from '../../shell/AppFrame';
import { ButtonLink, Page, PageHeader, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { helpSections } from './businessHelp';
import { useBusinessScope } from './useBusinessScope';

/**
 * What each business number means, in one place. The sentences are the API's own, read with the
 * overview (usually already loaded); without an answer, the ones kept in the app are shown.
 */
export default function HelpPage() {
  const scope = useBusinessScope();
  const { data, isError } = useBusinessOverview(scope.apiParams, { enabled: PASSES_OPEN });
  const waiting = PASSES_OPEN && !data && !isError;
  return (
    <PageArea>
      <Page width="medium">
        <ButtonLink variant="ghost" size="sm" className="-ml-2.5 mb-3" to={`/creator-hub/business${scope.linkSearch()}`}><ArrowLeft aria-hidden="true" />{hubBusiness.title}</ButtonLink>
        <PageHeader title={hubBusiness.help.title} />
        {waiting ? (
          <div aria-hidden="true" className="space-y-10">{[0, 1, 2].map((section) => <Skeleton key={section} className="h-56 rounded-2xl" />)}</div>
        ) : (
          <div className="space-y-10">
            {helpSections(data?.definitions).map(({ id, title, entries }) => (
              <section key={id} id={`help-${id}`} aria-labelledby={`help-${id}-title`} className="scroll-mt-[calc(var(--st-page-sticky)+1.5rem)]">
                <h2 id={`help-${id}-title`} className="mb-4 text-title font-semibold text-st-fg">{title}</h2>
                <dl className="space-y-4">
                  {entries.map(({ term, sentence }) => (
                    <div key={term} className="grid gap-x-8 gap-y-1 sm:grid-cols-[12rem_minmax(0,1fr)]">
                      <dt className="text-ui font-medium text-st-fg">{term}</dt>
                      <dd className="text-ui text-st-fg-2">{sentence}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        )}
      </Page>
    </PageArea>
  );
}
