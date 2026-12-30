import React from 'react';
import { useMyDiscussions } from '../../../hooks/useMyDiscussions';
import { usePurchasedPasses } from '../../../hooks/usePass';
import { profile } from '../../copy/profile';
import { PASSES_OPEN } from '../../hub/nav';
import { PageArea } from '../../shell/AppFrame';
import { Button, ButtonLink, EmptyState, LiveSearch, LoadError, Page, PageHeader, Skeleton, TabPanel, Tabs } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { ClaimPasses } from './ClaimPasses';
import { CreatorContacts } from './CreatorContacts';
import { MyDiscussions } from './MyDiscussions';
import { PassCard, passTitle } from './PassCard';

const text = profile.passes;
const GRID = 'grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3';
/** Above this many, the eye needs a search. */
const MANY = 6;
const TABS = ['passes', 'discussions'] as const;

/** What the person bought: each pass opens its videos. Beside them, the discussions of all the passes. */
export default function MyPassesPage() {
  const { data: passes, isPending, isFetching, refetch } = usePurchasedPasses();
  const [search, setSearch] = useUrlState<string>('q', '');
  const [tab, setTab] = useUrlState<(typeof TABS)[number]>('tab', 'passes', TABS);
  const unread = useMyDiscussions('yours', Boolean(passes?.length)).data?.pages[0].unread;
  const words = search.trim().toLowerCase();
  const shown = passes?.filter((pass) => `${passTitle(pass)} ${pass.channel?.name ?? ''}`.toLowerCase().includes(words)) ?? [];

  const list = () => {
    if (isPending) {
      return (
        <div aria-hidden="true" className={GRID}>
          {[0, 1, 2].map((card) => <div key={card}><Skeleton className="aspect-video rounded-lg" /><Skeleton className="mt-3 h-4 w-3/5" /><Skeleton className="mt-2 h-3 w-1/3" /></div>)}
        </div>
      );
    }
    if (!passes) return <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>;
    if (!passes.length) return <EmptyState title={text.none} action={PASSES_OPEN && <ButtonLink variant="solid" to="/discover">{text.find}</ButtonLink>} />;
    if (!shown.length) return <EmptyState title={text.noMatch} action={<Button onClick={() => setSearch('')}>{text.showAll}</Button>} />;
    return <ul className={GRID}>{shown.map((pass) => <PassCard key={pass.id} pass={pass} />)}</ul>;
  };

  const owned = (
    <>
      <ClaimPasses />
      {((passes?.length ?? 0) > MANY || search !== '') && <LiveSearch label={text.search} value={search} onChange={setSearch} className="mb-6 w-full sm:w-64" />}
      {list()}
      <CreatorContacts />
    </>
  );
  return (
    <PageArea>
      <Page>
        <PageHeader title={text.title} />
        {!passes?.length ? owned : (
          <Tabs
            label={text.tabs.label}
            value={tab}
            onChange={setTab}
            items={[{ value: 'passes', label: text.tabs.passes }, { value: 'discussions', label: text.tabs.discussions, count: unread || undefined }]}
          >
            <TabPanel value="passes" className="mt-6">{owned}</TabPanel>
            <TabPanel value="discussions" className="mt-6"><MyDiscussions passes={passes} /></TabPanel>
          </Tabs>
        )}
      </Page>
    </PageArea>
  );
}
