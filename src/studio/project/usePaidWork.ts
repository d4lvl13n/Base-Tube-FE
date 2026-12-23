import { useEffect, useRef, useState } from 'react';
import type { ThumbnailEditAction, ThumbnailEditTarget } from '../../components/common/PreciseThumbnailEditor';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { useStudioPricing } from '../../hooks/useStudioCapabilities';
import { isStudioTerminal, studioRetries, useStudioOperation } from '../../hooks/useStudioOperation';
import type { useStudioProject } from '../../hooks/useStudioProject';
import type { StudioEditPreserve, StudioIdea, StudioItemInput, StudioOperation, StudioOperationItem, StudioQuoteItem, StudioVersion } from '../../types/thumbnailStudio';
import { studioItemCredits } from '../../utils/studioPricing';
import { project as text } from '../copy/project';
import type { Brief } from '../brief/useBrief';
import { type EditRequest, type EditReview, editFromOperation, loadEditReviews, saveEditReviews } from './edits';

/** The words the edited image must show: the new ones, else those already on this very image. A server that does not tell an image's words is not asked to keep them. */
const wordsFor = ({ headline }: Pick<StudioVersion, 'headline'>, next?: string): Pick<StudioItemInput, 'headline'> => (headline === undefined ? {} : { headline: next ?? headline });

interface Started { retryOfItemId?: string; retryOf?: string; then?: (started: StudioOperation) => void }

export interface PaidWorkOptions {
  project: ReturnType<typeof useStudioProject>;
  brief: Brief;
  projectId: string;
  count: number;
  /** The declined creation these details replace. */
  revisedId?: string;
  onCreating: () => void;
  onEditing: (versionId: string) => void;
}

/**
 * Everything a project can start: creations, edits, audits and the free suggestions. One click
 * saves the details, asks the price and starts, all under one key: the exact request. A refusal
 * or a changed price then shows beside the button that asked, and starts nothing else.
 */
export function usePaidWork({ project, brief, projectId, count, revisedId, onCreating, onEditing }: PaidWorkOptions) {
  const account = useStudioAccount();
  const pricing = useStudioPricing();
  const operation = useStudioOperation(projectId, project.data?.activeOperations.map((item) => item.id), () => { void project.refresh(); });

  // What each edit asked for stays with its work, also after a reload.
  const [reviews, setReviews] = useState<Record<string, EditReview>>(() => loadEditReviews(account, projectId));
  useEffect(() => saveEditReviews(account, projectId, reviews), [account, projectId, reviews]);
  const tracked = operation.trackedIds.join('|');
  useEffect(() => {
    const ids = tracked.split('|');
    setReviews((current) => (Object.keys(current).every((id) => ids.includes(id)) ? current : Object.fromEntries(Object.entries(current).filter(([id]) => ids.includes(id)))));
  }, [tracked]);

  const afterStart = useRef(new Map<string, (started: StudioOperation) => void>());
  const settle = (key: string, started: StudioOperation | null | undefined) => {
    if (started) {
      afterStart.current.get(key)?.(started);
      void project.refresh();
    }
    return started;
  };
  const run = async (key: string, credits: number | null, items: (revisionId: string) => StudioQuoteItem[], options: Started = {}) => {
    if (options.then) afterStart.current.set(key, options.then);
    else afterStart.current.delete(key);
    return settle(key, await operation.run({
      key,
      credits,
      retryOf: options.retryOf,
      request: async () => {
        const saved = await project.save();
        return { items: items(saved.currentRevisionId), ...(options.retryOfItemId ? { retryOfItemId: options.retryOfItemId } : {}) };
      },
    }));
  };
  const confirm = async (key: string) => settle(key, await operation.confirm(key));

  const unit = studioItemCredits(pricing, 'generate');
  const creations = (revisionId: string, total: number): StudioQuoteItem[] =>
    Array.from({ length: total }, (_, index) => ({ projectId, revisionId, action: 'generate' as const, input: { conceptIndex: index, conceptCount: total, quality: 'high' as const } }));

  const createKey = `generate:${count}:${project.draft?.conceptMode ?? 'explore'}:${revisedId || ''}`;
  const create = {
    key: createKey,
    credits: unit === null ? null : unit * count,
    run: () => run(createKey, unit === null ? null : unit * count, (revisionId) => creations(revisionId, count), { then: onCreating }),
  };

  /** Creates ideas as the creator approved them. */
  const createIdeas = (ideas: StudioIdea[]) => {
    const key = `generate:ideas:${JSON.stringify(ideas)}`;
    const credits = unit === null ? null : unit * ideas.length;
    return {
      key,
      credits,
      run: () => run(key, credits, (revisionId) => creations(revisionId, ideas.length).map((item, index) => ({ ...item, input: { ...item.input, idea: ideas[index] } })), { then: onCreating }),
    };
  };

  /** A free suggestion. */
  const assist = (key: string, action: 'prepare_brief' | 'suggest_titles' | 'suggest_ideas' | 'describe_style', input: StudioItemInput) =>
    run(key, 0, (revisionId) => [{ projectId, revisionId, action, input }]);

  const retryCredits = (item: StudioOperationItem) => {
    if (item.retryMode !== 'new_preparation') return studioItemCredits(pricing, item.action, item.input);
    return unit === null ? null : unit * (item.input.conceptCount || 1);
  };
  const retryKey = (item: StudioOperationItem) => `retry:${item.id}`;
  const retry = (item: StudioOperationItem) => {
    const sameDetails = (revisionId: string) => { if (revisionId !== item.revisionId) throw new Error(text.video.changed); };
    const again = item.retryMode === 'new_preparation';
    return run(retryKey(item), retryCredits(item), (revisionId) => {
      sameDetails(revisionId);
      return again
        ? creations(item.revisionId, item.input.conceptCount || 1)
        : [{ projectId: item.projectId, revisionId: item.revisionId, action: item.action, input: item.input }];
    }, again ? { retryOf: item.id } : { retryOfItemId: item.id });
  };

  const startEdit = (key: string, versionId: string, request: EditRequest, input: StudioItemInput, action: 'edit' | 'overlay' = 'edit') => {
    onEditing(versionId);
    return run(key, studioItemCredits(pricing, action), (revisionId) => [{ projectId, revisionId, action, input }], {
      then: (started) => setReviews((current) => ({ ...current, [started.id]: { versionId, request } })),
    });
  };
  // New words are saved in the details first, so the next thumbnails carry them too.
  const keepWords = (words: string) => brief.override({ text: { mode: words.trim() ? 'exact' : 'none', value: words.trim() } });
  const keys = {
    edit: (versionId: string, target: ThumbnailEditTarget, words: string, preserve?: StudioEditPreserve[]) => `edit:${versionId}:${target}:${preserve?.join(',') || ''}:${words}`,
    overlay: (versionId: string, words: string) => `overlay:${versionId}:${words}`,
    correction: (versionId: string, findingIds: string[]) => `correction:${versionId}:${findingIds.join(',')}`,
    audit: (versionId: string, includePersonas: boolean) => `audit:${versionId}:${includePersonas}`,
    retry: retryKey,
    ofEditor: (versionId: string, action: ThumbnailEditAction) => (action.kind === 'overlay' ? keys.overlay(versionId, action.text) : keys.edit(versionId, action.target, action.text, action.preserve)),
  };
  const edit = ({ id: versionId, ...version }: StudioVersion, instruction: string, target: ThumbnailEditTarget, words?: string, preserve?: StudioEditPreserve[]) => {
    const newWords = target === 'headline' ? words : undefined;
    if (newWords !== undefined) keepWords(newWords);
    return startEdit(keys.edit(versionId, target, words ?? instruction, preserve), versionId, { kind: target, text: words ?? instruction, preserve },
      { sourceVersionId: versionId, instruction, ...wordsFor(version, newWords), ...(preserve?.length ? { preserve } : {}) });
  };
  const overlay = (versionId: string, words: string) => {
    keepWords(words);
    return startEdit(keys.overlay(versionId, words), versionId, { kind: 'overlay', text: words }, { sourceVersionId: versionId, text: words }, 'overlay');
  };
  /** `carried`: the audit was of an earlier version, so the server knows these fixes only by their words. */
  const correct = ({ id: versionId, ...version }: StudioVersion, instruction: string, findingIds: string[], carried = false) =>
    startEdit(keys.correction(versionId, findingIds), versionId, { kind: 'correction', text: instruction }, { sourceVersionId: versionId, instruction, ...wordsFor(version), ...(carried ? {} : { selectedFindingIds: findingIds }) });
  const audit = (versionId: string, includePersonas: boolean) =>
    run(keys.audit(versionId, includePersonas), studioItemCredits(pricing, 'audit', { includePersonas }), (revisionId) => [{ projectId, revisionId, action: 'audit', input: { sourceVersionId: versionId, includePersonas } }]);

  /** Puts failed work away, with the earlier tries it replaced: they would come back in its place. */
  const dismiss = (failed: StudioOperation) => {
    operation.forget(failed.id);
    studioRetries(operation.operations, operation.retryLinks).forEach((retry, itemId) => {
      const earlier = retry.id === failed.id && operation.operations.find((candidate) => candidate.items.some((item) => item.id === itemId));
      if (earlier) dismiss(earlier);
    });
  };

  /** What an edit asked for, from this tab or from the work itself. */
  const editOf = (item: StudioOperation): EditReview | null => { const known = editFromOperation(item); return known && (reviews[item.id] || known); };

  /** The edit of this version being made, if there is one. */
  const editing = (versionId: string): EditRequest | null => {
    for (const item of operation.operations) {
      const edit = isStudioTerminal(item.state) ? null : editOf(item);
      if (edit?.versionId === versionId) return edit.request;
    }
    // After a reload, until its state is known.
    const unread = operation.unreadIds.find((id) => reviews[id]?.versionId === versionId);
    return unread ? reviews[unread].request : null;
  };

  return {
    operation,
    dismiss,
    confirm,
    create,
    createIdeas,
    assist,
    retry,
    retryCredits,
    edit,
    overlay,
    correct,
    audit,
    keys,
    editCredits: studioItemCredits(pricing, 'edit'),
    auditCredits: (includePersonas: boolean) => studioItemCredits(pricing, 'audit', { includePersonas }),
    editOf,
    editing,
  };
}

export type PaidWork = ReturnType<typeof usePaidWork>;
