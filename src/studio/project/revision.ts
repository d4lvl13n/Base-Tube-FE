import { useQuery } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { studioOperationKey } from '../../hooks/useStudioOperation';
import type { StudioBriefInputV1, StudioOperation, StudioOperationItem } from '../../types/thumbnailStudio';

/** The same request would be refused again: only another idea can work. */
export const canRevise = (item: StudioOperationItem) =>
  item.action === 'generate' && item.state === 'failed' && (item.errorCode === 'GENERATION_DECLINED' || item.errorCode === 'PROVIDER_REJECTED');

/**
 * The refused item of the last creation, if any. Another browser has neither its id in storage
 * nor running work to follow, so the one the project names is read once.
 */
export function useRevisionOffer(account: string, projectId: string, savedId: string | undefined, live: StudioOperation[]) {
  const known = live.some((operation) => operation.id === savedId);
  const history = useQuery({
    queryKey: studioOperationKey(savedId || '', account),
    queryFn: () => thumbnailStudioApi.operation(savedId!),
    enabled: Boolean(savedId && !known),
    retry: false,
    staleTime: 60_000,
  });
  const own = (item: StudioOperationItem) => item.projectId === projectId && item.action === 'generate';
  const [last] = (!known && history.data ? [...live, history.data] : live)
    .filter((operation) => operation.startedAt && operation.items.some(own))
    .sort((a, b) => Date.parse(b.startedAt!) - Date.parse(a.startedAt!));
  const refused = last?.items.filter((item) => own(item) && canRevise(item)) || [];
  return refused.find((item) => item.errorCode === 'GENERATION_DECLINED') || refused[0];
}

export const IDEAS = ['reactions', 'contrast', 'focus'] as const;
export type Idea = typeof IDEAS[number];

/** Written for the image service, then changed by the creator before anything is sent. */
const SCENES: Record<Idea, string> = {
  reactions: 'Draw two original, fictional characters reacting to the same event. Put a surprised expression on one side and a deadpan response on the other. Use one simple prop between them to explain the joke.',
  contrast: 'Show two contrasting examples from the video side by side, drawn from the same angle. Use a single strong color change to highlight what differs.',
  focus: 'Show the subject in the foreground with one detail from the setting behind it. Use a tight crop, natural light and a simple background.',
};

const titleOf = (draft: StudioBriefInputV1) => draft.videoTitle.trim().replace(/\s+/g, ' ');

export function firstIdea(draft: StudioBriefInputV1): Idea {
  const context = [titleOf(draft), draft.creatorHook, draft.summary].join(' ');
  if (/\b(reactions?|pranks?|comedy|funny|humou?r|laughs?|jokes?|duo|two friends|both|réactions?|humour|blague)\b/i.test(context)) return 'reactions';
  return /\b(vs|versus|compare|comparison|before and after)\b/i.test(context) ? 'contrast' : 'focus';
}

export const sceneFor = (draft: StudioBriefInputV1, idea: Idea) =>
  `For “${titleOf(draft)}”, create an original illustration. ${SCENES[idea]} Leave clear space ${draft.outputFormat === 'portrait' ? 'at the top' : 'on the left'}.`;

/** The new idea in the brief. The images are left out of this project only: the files and the channel style stay. */
export const withIdea = (draft: StudioBriefInputV1, scene: string, withoutImages: boolean): StudioBriefInputV1 => ({
  ...draft,
  visualDirection: scene.trim(),
  ...(withoutImages ? { subjectAssetIds: [], overrides: { ...draft.overrides, faceAssetId: null, logoAssetId: null, styleAssetId: null } } : {}),
});
