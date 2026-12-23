import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAvailableCredits } from '../../hooks/useStudioBalance';
import { useStudioCapabilities, useStudioPricing, useStudioStartAvailability } from '../../hooks/useStudioCapabilities';
import { useStudioOperation } from '../../hooks/useStudioOperation';
import { invalidateStudioProjectLists, studioProjectKey } from '../../hooks/useStudioProject';
import type { StudioOperationItem, StudioProject } from '../../types/thumbnailStudio';
import { buildStudioBatchQuote } from '../../utils/studioBatch';
import { studioItemCredits } from '../../utils/studioPricing';
import { batch as text } from '../copy/compose';
import { BATCH_LIMIT, DOWNLOAD_LIMIT, gapOf, hasResults, isMaking, lastWork, pickedOf, progressOf, readChosen } from './batch';
import { type KeptChoice, readChoices, saveChoice } from './batchMemory';

/** Up to three videos and the one click that makes the thumbnails of all of them. */
export function useBatch(account: string) {
  const client = useQueryClient();
  const start = useStudioStartAvailability();
  const available = useStudioAvailableCredits();
  const pricing = useStudioPricing();
  const checking = useStudioCapabilities().data?.validation !== false;
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useState(() => readChosen(params.get('projects')));
  const [kept, setKept] = useState(() => readChoices(account));
  const [linking, setLinking] = useState<string | null>(null);
  const keep = (projectId: string, change: KeptChoice) => setKept((current) => saveChoice(account, current, projectId, change));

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
  // The number set here, else the one of its last creation: coming back never changes it.
  const countOf = (project: StudioProject) => [kept[project.id]?.count, project.lastGeneration?.conceptCount].find((count) => count === 1 || count === 2) ?? 2;
  const priceOf = (project: StudioProject) => (unit === null ? null : unit * countOf(project));
  // A video whose thumbnails are being made waits; the others can still be created.
  const open = projects.filter((project) => !isMaking(project.id, operation.operations));
  // One that cannot be created with the others stays out of the price, and says why.
  const eligible = open.filter((project) => !gapOf(project, open));
  const total = eligible.reduce((sum, project) => sum + countOf(project), 0);
  const createKey = `batch:${eligible.map((project) => `${project.id}:${countOf(project)}`).join(',')}`;
  const create = {
    key: createKey,
    count: total,
    credits: unit === null ? null : unit * total,
    run: () => {
      const shown = projects;
      const counts = Object.fromEntries(eligible.map((project) => [project.id, countOf(project)]));
      return operation.run({
        key: createKey,
        credits: unit === null ? null : unit * total,
        request: async () => buildStudioBatchQuote((await readAgain(shown)).filter((project) => counts[project.id]), counts),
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
      if (item.retryMode === 'new_preparation') return buildStudioBatchQuote([current], { [current.id]: item.input.conceptCount || 1 });
      return { items: [{ projectId: item.projectId, revisionId: item.revisionId, action: item.action, input: item.input }], retryOfItemId: item.id };
    },
  });

  // The thumbnails to download, six at most over all the videos.
  const picks = new Map<string, string[]>();
  let room = DOWNLOAD_LIMIT;
  for (const project of projects) {
    const ids = pickedOf(project, operation.operations, kept[project.id]?.picked).slice(0, room);
    picks.set(project.id, ids);
    room -= ids.length;
  }
  const pick = (project: StudioProject, ids: string[]) => keep(project.id, { picked: { ids, work: lastWork(project.id, operation.operations)?.id ?? null } });
  const versions = projects.flatMap((project) => project.versions).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const picked = {
    of: (project: StudioProject) => picks.get(project.id) ?? [],
    ids: projects.flatMap((project) => picks.get(project.id) ?? []),
    full: room <= 0,
    toggle: (project: StudioProject, id: string) => {
      const ids = picks.get(project.id) ?? [];
      pick(project, ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
    },
    /** How many one click can tick. */
    available: Math.min(versions.length, DOWNLOAD_LIMIT),
    every: versions.length <= DOWNLOAD_LIMIT,
    newest: () => {
      const ids = versions.slice(0, DOWNLOAD_LIMIT).map((version) => version.id);
      projects.forEach((project) => pick(project, project.versions.filter((version) => ids.includes(version.id)).map((version) => version.id)));
    },
  };

  /** Adds its YouTube link to a video without leaving the page. What is already written stays. */
  const link = async (projectId: string, url: string) => {
    setLinking(projectId);
    try {
      const project = await thumbnailStudioApi.project(projectId);
      const { id, artifact: { metadata } } = await thumbnailStudioApi.youtubeSource(projectId, project.lockVersion, url);
      const written = project.currentRevision.briefInput;
      const briefInput = { ...written, videoTitle: written.videoTitle.trim() ? written.videoTitle : metadata.title.slice(0, 500), summary: written.summary.trim() ? written.summary : metadata.description.slice(0, 3000) };
      await thumbnailStudioApi.patchProject(projectId, project.lockVersion, { briefInput, sourceProposalOperationId: id });
      await reread([projectId]);
    } finally {
      setLinking(null);
    }
  };

  return {
    chosen,
    choose,
    rows: chosen.map((id, index) => ({ id, project: reads[index]?.data, error: reads[index]?.error, reading: Boolean(reads[index]?.isFetching), read: () => void reads[index]?.refetch() })),
    projects,
    /** The videos that wait for nothing being made. */
    open,
    /** The videos the paid button creates for. */
    eligible,
    /** Something is there to download: creating is no longer what the page is for. */
    results: projects.some(hasResults),
    counts: { of: countOf, set: (id: string, count: number) => keep(id, { count }) },
    priceOf,
    create,
    retry: { key: retryKey, credits: retryCredits, run: retry },
    picked,
    link,
    linking,
    operation,
    progress: progressOf(operation.operations),
    /** Every video is read, and nothing else is being sent. */
    ready: projects.length === chosen.length,
    busy: operation.busy || linking !== null,
    available,
    blocked: start.message,
    checking,
  };
}

export type Batch = ReturnType<typeof useBatch>;
