import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, CircleAlert, CircleCheck, X } from 'lucide-react';
import { thumbnailStudioApi } from '../../../../../api/thumbnailStudio';
import { useStudioAccountState } from '../../../../../hooks/useStudioAccount';
import { isStudioTerminal, mergeStudioOperation, studioOperationKey } from '../../../../../hooks/useStudioOperation';
import { invalidateStudioProjectLists } from '../../../../../hooks/useStudioProject';
import { notifyStudioUsageChanged } from '../../../../../hooks/useStudioBalance';
import {
  dismissGeneration, GENERATION_CHANGED, GENERATION_TTL, generationProgress, pendingGenerations, StudioGeneration,
} from '../../../../../utils/studioGeneration';
import type { StudioOperation } from '../../../../../types/thumbnailStudio';
import { shell } from '../../../../../studio/copy/shell';
import { isWorkspacePath } from '../../../../../studio/shell/nav';
import { cn, IconButton, Spinner } from '../../../../../studio/ui';

/** Thumbnails being made on another page: they float above this one until they are ready. */
export function StudioGenerationNotices() {
  const { account, resolved } = useStudioAccountState();
  return resolved && account !== 'anonymous' ? <Notices key={account} account={account} /> : null;
}

function Notices({ account }: { account: string }) {
  const workspace = isWorkspacePath(useLocation().pathname);
  const [list, setList] = useState(() => pendingGenerations(account));
  useEffect(() => {
    const refresh = () => setList(pendingGenerations(account));
    window.addEventListener(GENERATION_CHANGED, refresh);
    const expiry = list.length ? window.setTimeout(refresh, Math.max(1, list[0].at + GENERATION_TTL - Date.now())) : undefined;
    return () => { window.clearTimeout(expiry); window.removeEventListener(GENERATION_CHANGED, refresh); };
  }, [account, list]);
  if (!list.length) return null;
  return (
    <div className={cn(
      'pointer-events-none fixed inset-x-4 z-st-bar flex flex-col items-end gap-2 sm:left-auto sm:w-80',
      // A project's own bars are at the bottom, and its tools on the right: over the image, it hides neither.
      workspace ? 'top-[calc(var(--st-topbar)+1rem)] lg:right-[21.25rem] xl:right-[23.75rem]' : 'bottom-[calc(var(--st-tabbar)+0.75rem+env(safe-area-inset-bottom))] md:bottom-6 md:right-6',
    )}>
      {list.map(job => <Notice key={job.operationId} account={account} job={job} />)}
    </div>
  );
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
  const failed = done && data.state !== 'succeeded' && data.state !== 'partial';
  const message = !done || data.state === 'partial' ? shell.making.progress(progress.ready, progress.total) : failed ? shell.making.failed : shell.making.ready;
  return (
    <div className="st-rise pointer-events-auto flex w-full items-center rounded-xl bg-st-overlay pr-1.5 shadow-st-float">
      <Link to={path} aria-label={`${message}. ${shell.making.open}`} className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-xl pl-4 pr-2 text-ui-sm font-medium text-st-fg">
        {!done ? <Spinner className="text-st-fg-2" />
          : failed ? <CircleAlert aria-hidden="true" className="size-4 shrink-0 text-st-danger-fg" />
            : <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-st-success-fg" />}
        <span role="status" className="min-w-0 flex-1">{message}</span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />
      </Link>
      <IconButton size="sm" label={shell.making.dismiss} tooltip={false} onClick={() => dismissGeneration(account, job.operationId)}><X aria-hidden="true" /></IconButton>
    </div>
  );
}
