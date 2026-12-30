/**
 * Centralized Query Keys for React Query
 * 
 * This file provides a standardized approach to query key management,
 * ensuring consistency across the application and making cache invalidation easier.
 * 
 * Key Principles:
 * 1. Hierarchical structure: ['entity', 'operation', ...params]
 * 2. Consistent naming patterns
 * 3. Type safety with TypeScript
 * 4. Easy invalidation by entity or operation level
 */

import { GetDiscoveryOptions } from '../types/discovery';

export const queryKeys = {
  // User-related queries
  user: {
    // User root key - invalidates all user queries
    all: ['user'] as const,
    
    // Profile queries
    profile: (userId?: string) => [...queryKeys.user.all, 'profile', userId] as const,
    
    // Wallet queries  
    wallet: () => [...queryKeys.user.all, 'wallet'] as const,
  },

  // Video-related queries
  video: {
    // Video root key - invalidates all video queries
    all: ['video'] as const,
    
    // Single video by ID
    byId: (id: string) => [...queryKeys.video.all, id] as const,
    
    // Video progress tracking
    progress: (videoId: string) => [...queryKeys.video.all, 'progress', videoId] as const,
  },

  // Videos (plural) - for lists and collections
  videos: {
    // Videos root key - invalidates all video list queries
    all: ['videos'] as const,
    
    // Trending videos with parameters
    trending: (timeFrame?: string, params?: GetDiscoveryOptions) => 
      [...queryKeys.videos.all, 'trending', timeFrame, params] as const,
    
    // Channel videos
    byChannel: (channelId: string, params?: any) => 
      [...queryKeys.videos.all, 'channel', channelId, params] as const,
    
    // Search results
    search: (query: string, filters?: any) => 
      [...queryKeys.videos.all, 'search', query, filters] as const,
  },

  // Channel-related queries
  channel: {
    // Channel root key
    all: ['channel'] as const,
    
    // Single channel by ID or identifier
    byId: (identifier: string) => [...queryKeys.channel.all, identifier] as const,
    
    // Channel subscribers
    subscribers: (channelId: string) => [...queryKeys.channel.all, 'subscribers', channelId] as const,

    // NOTE: channel analytics do NOT live here. They are a separate namespace
    // (queryKeys.analytics.channel) so that invalidating analytics does not
    // also drop the channel's own record that queries/publicContent keeps on
    // ['channel', id]. There used to be a channel.analytics() factory emitting
    // ['channel', 'analytics', id, period], which matched nothing.
  },

  // Analytics-related queries.
  //
  // THE hierarchy is ['analytics', channelId, <metric>, ...params]. Every
  // creator-analytics hook builds its key through these factories, and
  // invalidateChannelAnalytics invalidates queryKeys.analytics.channel(id), so
  // there is exactly one definition of the prefix. Do not hand-write an
  // analytics query key.
  analytics: {
    // Analytics root key
    all: ['analytics'] as const,

    // Everything recorded for one channel — the invalidation prefix.
    channel: (channelId?: string) => [...queryKeys.analytics.all, channelId] as const,

    // One metric for a channel, plus whatever params key it (the period, the
    // pagination/sort options, ...). Params that are absent are simply omitted,
    // so channelMetric(id, 'socialMetrics') is ['analytics', id, 'socialMetrics'].
    channelMetric: (channelId: string | undefined, metric: string, ...params: unknown[]) =>
      [...queryKeys.analytics.channel(channelId), metric, ...params] as const,

    // Video analytics
    video: (videoId: string, period?: string) =>
      [...queryKeys.analytics.all, 'video', videoId, period] as const,

    // Dashboard analytics
    dashboard: (timeRange: string) =>
      [...queryKeys.analytics.all, 'dashboard', timeRange] as const,
  },

  // Content Pass related queries
  passes: {
    // Passes root key
    all: ['passes'] as const,
    
    // Single pass by ID
    byId: (passId: string) => [...queryKeys.passes.all, passId] as const,
    
    // User's passes
    byUser: (userId?: string) => [...queryKeys.passes.all, 'user', userId] as const,
    
    // Channel passes
    byChannel: (channelId: string) => [...queryKeys.passes.all, 'channel', channelId] as const,
  },

  /** The inside of a pass, as its creator manages it. */
  passSpaceCreator: {
    all: (passId: string) => ['passSpaceCreator', passId] as const,
    files: (passId: string) => ['passSpaceCreator', passId, 'files'] as const,
    note: (passId: string) => ['passSpaceCreator', passId, 'note'] as const,
    update: (passId: string) => ['passSpaceCreator', passId, 'update'] as const,
    discussion: (passId: string) => ['passSpaceCreator', passId, 'discussion'] as const,
  },

  // The creator's business view (/creator/business). Every key carries the
  // full parameter object, so a period / channel / filter change is a new key.
  creatorBusiness: {
    all: ['creatorBusiness'] as const,
    overview: (params: object) => [...queryKeys.creatorBusiness.all, 'overview', params] as const,
    passes: (params: object) => [...queryKeys.creatorBusiness.all, 'passes', params] as const,
    allPasses: (params: object) => [...queryKeys.creatorBusiness.all, 'allPasses', params] as const,
    pass: (passId: string, params: object) => [...queryKeys.creatorBusiness.all, 'pass', passId, params] as const,
    customers: (params: object) => [...queryKeys.creatorBusiness.all, 'customers', params] as const,
    customer: (customerId: string, params: object) =>
      [...queryKeys.creatorBusiness.all, 'customer', customerId, params] as const,
    sources: (params: object) => [...queryKeys.creatorBusiness.all, 'sources', params] as const,
    payouts: (params: object) => [...queryKeys.creatorBusiness.all, 'payouts', params] as const,
    passVideoWatch: (channelId: number, params: object) =>
      [...queryKeys.creatorBusiness.all, 'passVideoWatch', channelId, params] as const,
  },

  // The creator's API keys and the shared daily upload quota (/api/keys).
  apiKeys: {
    all: ['apiKeys'] as const,
  },

  // Onchain pass (access + purchase status)
  onchainPass: {
    all: ['onchainPass'] as const,
    access: (passId: string) => [...queryKeys.onchainPass.all, 'access', passId] as const,
    purchaseStatus: (purchaseId: string) => [...queryKeys.onchainPass.all, 'purchaseStatus', purchaseId] as const,
    cryptoQuote: (passId: string) => [...queryKeys.onchainPass.all, 'cryptoQuote', passId] as const,
    pendingPurchases: () => [...queryKeys.onchainPass.all, 'pendingPurchases'] as const,
  },

  // Comments
  comments: {
    // Comments root key
    all: ['comments'] as const,
    
    // Comments for a video
    byVideo: (videoId: string) => [...queryKeys.comments.all, 'video', videoId] as const,
  },

  // Search and discovery
  discovery: {
    // Discovery root key
    all: ['discovery'] as const,
    
    // Trending content
    trending: (params?: GetDiscoveryOptions) => [...queryKeys.discovery.all, 'trending', params] as const,
    
    // Featured content
    featured: () => [...queryKeys.discovery.all, 'featured'] as const,
  },
} as const;

/**
 * Utility functions for cache invalidation
 */
export const invalidationHelpers = {
  // Invalidate all user-related data
  invalidateUser: (queryClient: any, userId?: string) => {
    if (userId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.profile(userId) });
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.all });
    }
  },

  // Invalidate video data
  invalidateVideo: (queryClient: any, videoId?: string) => {
    if (videoId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.video.byId(videoId) });
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.video.all });
    }
  },

  // Invalidate video lists (trending, search, etc.)
  invalidateVideoLists: (queryClient: any) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.videos.all });
  },

  // Invalidate channel data (the record itself AND its analytics)
  invalidateChannel: (queryClient: any, channelId?: string) => {
    if (channelId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.channel.byId(channelId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.channel(channelId) });
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.channel.all });
    }
  },

  // Invalidate analytics data.
  //
  // The 'channel' scope used to build ['analytics', 'channel', id, ''] — a key
  // no query has ever registered, so this silently invalidated nothing. It now
  // goes through the same factory the hooks use.
  invalidateAnalytics: (queryClient: any, scope?: 'channel' | 'video', id?: string) => {
    if (scope && id) {
      if (scope === 'channel') {
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.channel(id) });
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.video(id) });
      }
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    }
  },
}; 