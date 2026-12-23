import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { ApiKeysResponse } from '../../../api/apiKeys';
import { useApiKeys } from '../../../hooks/useApiKeys';
import { plainApiError } from '../../../utils/plainApiError';
import { hubApi as words } from '../../copy/hubApi';
import { PageArea } from '../../shell/AppFrame';
import { Button, buttonClass, EmptyState, LoadError, Notice, Page, PageHeader } from '../../ui';
import { DOCS_URL } from './addresses';
import { CreateKeyDialog } from './CreateKeyDialog';
import { KeyLists, KeysSkeleton } from './KeyLists';
import { Terminal } from './Terminal';
import { Today } from './Today';

/** The account's API keys: make one, see what each may do, stop one. */
export default function ApiKeysPage() {
  const { data, error, isFetching, refetch } = useApiKeys();
  const [creating, setCreating] = useState(false);
  const atLimit = Boolean(data && data.activeKeys >= data.maxActiveKeys);
  const empty = data?.activeKeys === 0;
  const create = <Button variant="primary" disabled={!data || atLimit} onClick={() => setCreating(true)}>{words.create}</Button>;
  return (
    <PageArea>
      <Page width="medium">
        <PageHeader
          title={words.title}
          actions={(
            <>
              {DOCS_URL && <a href={DOCS_URL} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'ghost' })}>{words.docs}<ExternalLink aria-hidden="true" /></a>}
              {/* Without a key, the button stands in the middle of the page. */}
              {!empty && create}
            </>
          )}
        />
        {data ? <Keys data={data} atLimit={atLimit} create={create} />
          : error ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{plainApiError(error, words.failed).message}</LoadError>
          : <KeysSkeleton />}
      </Page>
      {data && <CreateKeyDialog open={creating} onOpenChange={setCreating} defaultScopes={data.defaultScopes} />}
    </PageArea>
  );
}

function Keys({ data, atLimit, create }: { data: ApiKeysResponse; atLimit: boolean; create: React.ReactNode }) {
  return (
    <div className="space-y-10">
      {atLimit && <Notice tone="warning">{words.atLimit(data.maxActiveKeys)}</Notice>}
      {data.activeKeys === 0 && <EmptyState className="py-10" title={words.none} action={create} />}
      <KeyLists keys={data.keys} />
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <Terminal />
        <Today uploads={data.dailyUploads} />
      </div>
    </div>
  );
}
