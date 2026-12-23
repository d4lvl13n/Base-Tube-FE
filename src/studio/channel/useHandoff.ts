import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import type { StudioErrorInfo } from '../../api/studioErrors';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { studioStartKey } from '../../hooks/useStudioOperation';
import { invalidateStudioProjectLists } from '../../hooks/useStudioProject';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';

export interface HandoffSelection { videoId: string; experimentId: string }
export type HandoffResult = Awaited<ReturnType<typeof thumbnailStudioApi.channelProjects>>;
export type VideoFormat = 'long' | 'short' | 'unknown';

/** The server refuses more in one request. */
export const HANDOFF_LIMIT = 3;

/** `error` is null when nothing was asked. */
export interface HandoffAnswer { result: HandoffResult | null; error: StudioErrorInfo | null }

/**
 * From a suggestion of the audit to a project, free of charge. The server decides which
 * videos can be used. Only ids are sent: the private numbers of the report never leave it.
 */
export function useHandoff(audit: ChannelPackagingAuditV2) {
  const account = useStudioAccount();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const enabled = Boolean(account !== 'anonymous' && audit.id && audit.experiments?.length);
  const query = {
    queryKey: ['thumbnail-studio', account, 'channel-context', audit.id],
    queryFn: () => thumbnailStudioApi.channelContext(audit.id!),
    retry: false as const,
  };
  const context = useQuery({ ...query, enabled });

  /** The same choice keeps the same key: a second click or a retry never makes a second project. */
  const create = async (selections: HandoffSelection[], profileId?: string): Promise<HandoffAnswer> => {
    if (busy || !selections.length) return { result: null, error: null };
    setBusy(true);
    try {
      const body = {
        selections: [...selections].sort((a, b) => a.videoId.localeCompare(b.videoId)).map(({ videoId, experimentId }) => ({ videoId, experimentId })),
        ...(profileId ? { profileId } : {}),
      };
      const key = studioStartKey(`handoff:${account}:${audit.id}:${JSON.stringify(body)}`);
      const result = await thumbnailStudioApi.channelProjects(audit.id!, body, key);
      invalidateStudioProjectLists(client, account);
      return { result, error: null };
    } catch (error) {
      return { result: null, error: studioError(error) };
    } finally {
      setBusy(false);
    }
  };

  return {
    account,
    eligible: context.data?.eligibleExperiments ?? [],
    /** Waits for the server's list when it is still on its way. */
    canCreate: async ({ videoId, experimentId }: HandoffSelection): Promise<boolean> => {
      if (!enabled) return false;
      try {
        const { eligibleExperiments } = await client.ensureQueryData(query);
        return eligibleExperiments.some((row) => row.experimentId === experimentId && row.videoIds.includes(videoId));
      } catch {
        return false;
      }
    },
    /** As YouTube says it, never guessed from the duration. */
    formatOf: (videoId: string): VideoFormat => context.data?.videos.find((video) => video.videoId === videoId)?.format ?? 'unknown',
    busy,
    create,
  };
}

export type Handoff = ReturnType<typeof useHandoff>;
