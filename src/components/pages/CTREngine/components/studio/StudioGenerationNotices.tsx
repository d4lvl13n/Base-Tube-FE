import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../../../../api/thumbnailStudio';
import { useStudioAccountState } from '../../../../../hooks/useStudioAccount';
import { isStudioTerminal, mergeStudioOperation, studioOperationKey } from '../../../../../hooks/useStudioOperation';
import { invalidateStudioProjectLists } from '../../../../../hooks/useStudioProject';
import { notifyStudioUsageChanged } from '../../../../../hooks/useStudioBalance';
import {
  dismissGeneration, GENERATION_CHANGED, GENERATION_TTL, generationProgress, pendingGenerations, StudioGeneration,
} from '../../../../../utils/studioGeneration';
import type { StudioOperation } from '../../../../../types/thumbnailStudio';

export function StudioGenerationNotices() {
  const { account, resolved } = useStudioAccountState();
  return resolved && account !== 'anonymous' ? <Notices key={account} account={account} /> : null;
}

function Notices({ account }: { account: string }) {
  const [list, setList] = useState(() => pendingGenerations(account));
  useEffect(() => {
    const refresh = () => setList(pendingGenerations(account));
    window.addEventListener(GENERATION_CHANGED, refresh);
    const expiry = list.length ? window.setTimeout(refresh, Math.max(1, list[0].at + GENERATION_TTL - Date.now())) : undefined;
    return () => { window.clearTimeout(expiry); window.removeEventListener(GENERATION_CHANGED, refresh); };
  }, [account, list]);
  return <>{list.map(job => <Notice key={job.operationId} account={account} job={job} />)}</>;
}

function Notice({ account, job }: { account: string; job: StudioGeneration }) {
  const { pathname } = useLocation();
  const client = useQueryClient();
  const path = `/ai-thumbnails/projects/${job.projectId}`;
  const here = pathname.replace(/\/$/, '') === path;
  const queryKey = studioOperationKey(job.operationId, account);
  // On the project page its existing observer owns polling. Elsewhere only read
  // accepted work, sharing its cache and never resubmitting a start.
  const { data, error } = useQuery({
    queryKey,
    queryFn: async () => {
      const next = await thumbnailStudioApi.operation(job.operationId);
      if (isStudioTerminal(next.state)) {
        invalidateStudioProjectLists(client, account);
        notifyStudioUsageChanged();
      }
      return mergeStudioOperation(client.getQueryData<StudioOperation>(queryKey), next);
    },
    enabled: query => !here && !(query.state.data && isStudioTerminal(query.state.data.state)),
    retry: false,
    staleTime: 5000,
    refetchInterval: query => query.state.data && isStudioTerminal(query.state.data.state)
      ? false : query.state.error ? 30_000 : 5_000,
  });
  const denied = [403, 404].includes((error as { response?: { status?: number } } | null)?.response?.status ?? 0);
  const progress = data && generationProgress(data);
  const invalid = denied || Boolean(data && (!data.startedAt || !progress || data.id !== job.operationId ||
    data.items.some(item => item.projectId !== job.projectId)));
  const done = Boolean(data && isStudioTerminal(data.state));
  useEffect(() => {
    if (invalid || (here && done)) dismissGeneration(account, job.operationId);
  }, [account, done, here, invalid, job.operationId]);
  if (here || invalid || !progress || !data) return null;
  const message = !done ? progress.stage : data.state === 'succeeded' ? 'Your thumbnails are ready'
    : data.state === 'partial' ? 'Some thumbnails are ready' : 'Generation failed';
  return <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-orange-400/30 bg-orange-400/5 p-3 text-sm text-white">
    <span role="status">{message} · {progress.label}</span>
    <Link className="ml-auto text-orange-300 underline" to={path}>{done ? 'View results' : 'Return to project'}</Link>
    <button type="button" className="text-zinc-300 underline" onClick={() => dismissGeneration(account, job.operationId)}>Dismiss</button>
  </div>;
}
