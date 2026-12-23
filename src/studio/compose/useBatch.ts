import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAvailableCredits } from '../../hooks/useStudioBalance';
import { useStudioCapabilities, useStudioPricing, useStudioStartAvailability } from '../../hooks/useStudioCapabilities';
import { useStudioOperation } from '../../hooks/useStudioOperation';
import { invalidateStudioProjectLists, studioProjectKey } from '../../hooks/useStudioProject';
import type { StudioOperationItem, StudioProject, StudioVersion } from '../../types/thumbnailStudio';
import { buildStudioBatchQuote } from '../../utils/studioBatch';
import { studioItemCredits } from '../../utils/studioPricing';
import { batch as text } from '../copy/compose';
import type { Quality } from '../create/CreateAction';
import { BATCH_LIMIT, gapOf, isMaking, progressOf, readChosen } from './batch';

/** Up to three videos and the one click that makes the thumbnails of all of them. */
export function useBatch(account: string) {
  const client = useQueryClient();
  const start = useStudioStartAvailability();
  const available = useStudioAvailableCredits();
  const pricing = useStudioPricing();
  const checking = useStudioCapabilities().data?.validation !== false;
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState(() => readChosen(params.get('projects')));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [quality, setQuality] = useState<Quality>('high');
  const [choosing, setChoosing] = useState<string | null>(null);
  const [refused, setRefused] = useState<{ projectId: string; message: string } | null>(null);

  const reads = useQueries({
    queries: chosen.map((id) => ({ queryKey: studioProjectKey(id, account), queryFn: () => thumbnailStudioApi.project(id), retry: false })),
  });
  const projects = reads.flatMap((read) => (read.data ? [read.data] : []));
  const reread = (ids: string[]) => {
    invalidateStudioProjectLists(client, account);
    return Promise.all(ids.map((id) => client.invalidateQueries({ queryKey: studioProjectKey(id, account) })));
  };
  const operation = useStudioOperation(
    `batch:${chosen.slice().sort().join(',')}`,
    projects.flatMap((project) => project.activeOperations.map((item) => item.id)),
    () => void reread(chosen),
  );

  const choose = (ids: string[]) => {
    const next = ids.slice(0, BATCH_LIMIT);
    setChosen(next);
    setParams({ projects: next.join(',') }, { replace: true });
  };

  // The details read now must be the details on screen: a batch never starts on
  // instructions the creator has not seen.
  const readAgain = async (shown: StudioProject[]) => {
    const current = await Promise.all(chosen.map((id) => thumbnailStudioApi.project(id)));
    for (const project of current) client.setQueryData(studioProjectKey(project.id, account), project);
    if (current.some((project) => shown.find((old) => old.id === project.id)?.currentRevisionId !== project.currentRevisionId)) throw new Error(text.changed);
    return current;
  };

  const unit = studioItemCredits(pricing, 'generate');
  const countOf = (project: StudioProject) => counts[project.id] || 2;
  const priceOf = (project: StudioProject) => (unit === null ? null : unit * countOf(project));
  // A video whose thumbnails are being made waits; the others can still be created.
  const open = projects.filter((project) => !isMaking(project.id, operation.operations));
  const total = open.reduce((sum, project) => sum + countOf(project), 0);
  const createKey = `batch:${open.map((project) => `${project.id}:${countOf(project)}`).join(',')}:${quality}`;
  const create = {
    key: createKey,
    count: total,
    credits: unit === null ? null : unit * total,
    run: () => {
      const shown = projects;
      const ids = open.map((project) => project.id);
      return operation.run({
        key: createKey,
        credits: unit === null ? null : unit * total,
        request: async () => buildStudioBatchQuote((await readAgain(shown)).filter((project) => ids.includes(project.id)), counts, quality),
      });
    },
  };

  const retryKey = (item: StudioOperationItem) => `retry:${item.id}`;
  const retryCredits = (item: StudioOperationItem) => {
    if (item.retryMode !== 'new_preparation') return studioItemCredits(pricing, item.action, item.input);
    return unit === null ? null : unit * (item.input.conceptCount || 1);
  };
  const retry = (item: StudioOperationItem) => operation.run({
    key: retryKey(item),
    credits: retryCredits(item),
    retryOf: item.retryMode === 'new_preparation' ? item.id : undefined,
    request: async () => {
      const current = await thumbnailStudioApi.project(item.projectId);
      client.setQueryData(studioProjectKey(current.id, account), current);
      if (current.currentRevisionId !== item.revisionId) throw new Error(text.videoChanged);
      if (item.retryMode === 'new_preparation') return buildStudioBatchQuote([current], { [current.id]: item.input.conceptCount || 1 }, item.input.quality || 'high');
      return { items: [{ projectId: item.projectId, revisionId: item.revisionId, action: item.action, input: item.input }], retryOfItemId: item.id };
    },
  });

  /** The thumbnail a video will use, against the project as it is now. */
  const use = async (version: StudioVersion) => {
    setChoosing(version.id);
    setRefused(null);
    try {
      const { lockVersion } = await thumbnailStudioApi.project(version.projectId);
      await thumbnailStudioApi.patchProject(version.projectId, lockVersion, { selectedVersionId: version.id });
      await reread([version.projectId]);
    } catch (failure) {
      setRefused({ projectId: version.projectId, message: studioError(failure).message });
    } finally {
      setChoosing(null);
    }
  };

  return {
    chosen,
    choose,
    rows: chosen.map((id, index) => ({ id, project: reads[index]?.data, error: reads[index]?.error, reading: Boolean(reads[index]?.isFetching), read: () => void reads[index]?.refetch() })),
    projects,
    /** The videos the button creates for. */
    open,
    gaps: open.filter((project) => gapOf(project, open)).length,
    counts: { of: countOf, set: (id: string, count: number) => setCounts((current) => ({ ...current, [id]: count })) },
    priceOf,
    quality,
    setQuality,
    create,
    retry: { key: retryKey, credits: retryCredits, run: retry },
    use,
    choosing,
    /** Why the last choice of a thumbnail was not saved. */
    refused,
    operation,
    progress: progressOf(operation.operations),
    /** Every video is read, and nothing else is being sent. */
    ready: projects.length === chosen.length,
    busy: operation.busy || choosing !== null,
    available,
    blocked: start.message,
    checking,
  };
}

export type Batch = ReturnType<typeof useBatch>;
