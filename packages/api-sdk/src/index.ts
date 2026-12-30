import type { AxiosInstance } from 'axios';
import { createHttpClient } from './client';
import type { BasetubeClientConfig } from './config';
import { createVideosApi } from './endpoints/videos';
import { createDiscoveryApi, createSearchApi } from './endpoints/discovery';
import { createChannelsApi } from './endpoints/channels';
import { createAnalyticsApi } from './endpoints/analytics';
import { createProfileApi } from './endpoints/profile';
import { createAuthApi, createWeb3AuthApi } from './endpoints/web3auth';
import { createEngagementApi } from './endpoints/engagement';
import { createPassesApi } from './endpoints/passes';
import { createAccessApi, createPurchasesApi } from './endpoints/purchases';
import { createUploadApi } from './upload';
import { createCreatorDraftsApi } from './drafts';
import { createThumbnailStudioApi } from './endpoints/thumbnailStudio';
import { createReportsApi } from './endpoints/reports';

export * from './types';
export * from './upload';
export * from './drafts';
export * from './auth';
export type { BasetubeClientConfig, TokenProvider } from './config';
export { createHttpClient } from './client';
export { buildSearchQuery } from './endpoints/discovery';
export { DEFAULT_VIEW_TRACKING_CONFIG } from './endpoints/engagement';
export type { RecordViewOutcome } from './endpoints/engagement';
export * from './viewTracking/session';
export { createThumbnailStudioApi } from './endpoints/thumbnailStudio';
export {
  REPORT_REASON_MAX_LENGTH,
  composeReportReason,
  reportFailureOf,
} from './endpoints/reports';

export interface BasetubeClient {
  videos: ReturnType<typeof createVideosApi>;
  discovery: ReturnType<typeof createDiscoveryApi>;
  search: ReturnType<typeof createSearchApi>;
  channels: ReturnType<typeof createChannelsApi>;
  /** The statistics of the channels a person owns. */
  analytics: ReturnType<typeof createAnalyticsApi>;
  profile: ReturnType<typeof createProfileApi>;
  engagement: ReturnType<typeof createEngagementApi>;
  passes: ReturnType<typeof createPassesApi>;
  access: ReturnType<typeof createAccessApi>;
  purchases: ReturnType<typeof createPurchasesApi>;
  /** Upload V2 control plane (`/api/v1/videos/uploads/*`). */
  uploads: ReturnType<typeof createUploadApi>;
  /** Creator drafts (`/api/v1/creator-drafts/*`, see `base-be/docs/CREATOR_DRAFTS_API.md`). */
  creatorDrafts: ReturnType<typeof createCreatorDraftsApi>;
  thumbnailStudio: ReturnType<typeof createThumbnailStudioApi>;
  /** "Report this" for videos and comments (admin Moderation queue). */
  reports: ReturnType<typeof createReportsApi>;
  web3auth: ReturnType<typeof createWeb3AuthApi>;
  auth: ReturnType<typeof createAuthApi>;
  /** Escape hatch to the underlying axios instance for not-yet-wrapped routes. */
  http: AxiosInstance;
}

/**
 * Creates a fully-typed BaseTube API client.
 *
 * @example
 * const client = createBasetubeClient({
 *   baseUrl: 'https://beta.base.tube',
 *   getToken: () => clerk.session?.getToken() ?? null,
 * });
 * const { data } = await client.videos.getTrending({ limit: 10 });
 */
export function createBasetubeClient(config: BasetubeClientConfig): BasetubeClient {
  const http = createHttpClient(config);
  return {
    videos: createVideosApi(http),
    discovery: createDiscoveryApi(http),
    search: createSearchApi(http),
    channels: createChannelsApi(http),
    analytics: createAnalyticsApi(http),
    profile: createProfileApi(http),
    engagement: createEngagementApi(http),
    passes: createPassesApi(http),
    access: createAccessApi(http),
    purchases: createPurchasesApi(http),
    uploads: createUploadApi(http),
    creatorDrafts: createCreatorDraftsApi(http),
    thumbnailStudio: createThumbnailStudioApi(http),
    reports: createReportsApi(http),
    web3auth: createWeb3AuthApi(http),
    auth: createAuthApi(http),
    http,
  };
}
