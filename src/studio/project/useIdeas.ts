import { useEffect, useState } from 'react';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import type { StudioIdea, StudioOperation } from '../../types/thumbnailStudio';
import type { PaidWork } from './usePaidWork';

export const MAX_CREATED = 3;

export interface IdeaCard { key: string; idea: StudioIdea }
/** What the creator can rewrite. */
export type IdeaWords = Pick<StudioIdea, 'scene' | 'headline' | 'title'>;
/** The creator's changes and choices. They stay in this browser until the ideas are replaced. */
export interface IdeaChoices { changes: Record<string, Partial<IdeaWords>>; chosen: string[] | null }

const NOTHING: IdeaChoices = { changes: {}, chosen: null };
const storageKey = (account: string, projectId: string) => `thumbnail-studio:ideas:v1:${account}:${projectId}`;
function read(key: string): IdeaChoices {
  try {
    const kept = JSON.parse(localStorage.getItem(key) || 'null') as IdeaChoices | null;
    return kept && typeof kept.changes === 'object' && (kept.chosen === null || Array.isArray(kept.chosen)) ? kept : NOTHING;
  } catch { return NOTHING; }
}

const asksIdeas = (operation: StudioOperation) => operation.items.some((item) => item.action === 'suggest_ideas');

/** The ideas of a project, the first ones asked first, as the creator rewrote them. */
export function ideaCards(operations: StudioOperation[], changes: IdeaChoices['changes'] = {}): IdeaCard[] {
  return operations.filter(asksIdeas)
    .sort((a, b) => Date.parse(a.startedAt || '') - Date.parse(b.startedAt || ''))
    .flatMap(({ id, items }) => items.flatMap(({ artifact }) => (artifact?.kind === 'idea_suggestions' ? artifact.ideas : []))
      .map((idea, index) => ({ key: `${id}:${index}`, idea: { ...idea, ...changes[`${id}:${index}`] } })));
}

/** Free ideas to read, change and choose from. Only the chosen ones are created, and paid for. */
export function useIdeas({ work, projectId, revisionId, dirty, count, onOpen }: {
  work: PaidWork;
  projectId: string;
  revisionId: string;
  /** Details not saved yet. */
  dirty: boolean;
  /** How many are chosen at first. */
  count: number;
  onOpen: () => void;
}) {
  const storage = storageKey(useStudioAccount(), projectId);
  const [choices, setChoices] = useState(() => read(storage));
  useEffect(() => {
    try {
      if (choices === NOTHING) localStorage.removeItem(storage);
      else localStorage.setItem(storage, JSON.stringify(choices));
    } catch { /* Kept on this page only. */ }
  }, [storage, choices]);

  const asked = work.operation.operations.filter(asksIdeas);
  const cards = ideaCards(asked, choices.changes);
  const known = choices.chosen?.filter((key) => cards.some((card) => card.key === key));
  const chosen = known ?? cards.slice(0, count).map((card) => card.key);
  /** Ideas for a title that is no longer this one. */
  const outdated = cards.length > 0 && (dirty || asked.some((operation) => operation.items.some((item) => item.revisionId !== revisionId)));

  const avoid = outdated ? [] : Array.from(new Set(cards.map(({ idea }) => idea.angle)));
  const askKey = `suggest_ideas:${avoid.length}`;
  const ask = async () => {
    const replaced = outdated ? asked.map((operation) => operation.id) : [];
    const started = await work.assist(askKey, 'suggest_ideas', { avoid });
    if (!started || !replaced.length) return;
    replaced.forEach(work.operation.forget);
    setChoices(NOTHING);
  };

  const picked = cards.filter((card) => chosen.includes(card.key)).map(({ idea }) => ({ ...idea, scene: idea.scene.trim(), headline: idea.headline.trim(), title: idea.title.trim() }));
  return {
    cards,
    chosen,
    outdated,
    askKey,
    ask,
    /** Shows the ideas, and finds some when there are none for these details. */
    open: () => { onOpen(); if (!cards.length || outdated) void ask(); },
    change: (key: string, words: Partial<IdeaWords>) => setChoices((current) => ({ ...current, changes: { ...current.changes, [key]: { ...current.changes[key], ...words } } })),
    toggle: (key: string) => setChoices((current) => ({
      ...current,
      chosen: chosen.includes(key) ? chosen.filter((item) => item !== key) : chosen.length < MAX_CREATED ? [...chosen, key] : chosen,
    })),
    picked,
    /** An idea without a picture cannot be drawn. */
    incomplete: picked.some((idea) => !idea.scene),
    create: work.createIdeas(picked),
  };
}
export type Ideas = ReturnType<typeof useIdeas>;
