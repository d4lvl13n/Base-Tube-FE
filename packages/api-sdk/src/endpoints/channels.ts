import type { AxiosInstance } from 'axios';
import type {
  Channel,
  ChannelOverviewResponse,
  ChannelResponse,
  GetChannelsOptions,
  GetChannelsResponse,
  PopularChannelsResponse,
  SubscribedChannelsResponse,
} from '../types/channel';
import type { PaginatedEnvelope, SuccessEnvelope } from '../types/common';
import type { Video } from '../types/video';

export function createChannelsApi(http: AxiosInstance) {
  return {
    /** Channel and first video page; additive, existing reads remain available. */
    async overview(identifier: string | number, limit = 12): Promise<ChannelOverviewResponse> {
      const res = await http.get<ChannelOverviewResponse>(`/api/v1/channels/${encodeURIComponent(String(identifier))}/overview`, { params: { limit } });
      return res.data;
    },

    /** `GET /api/v1/channels` — note: list lives under `channels`, not `data`. */
    async list(options: GetChannelsOptions = {}): Promise<GetChannelsResponse> {
      const res = await http.get<GetChannelsResponse>('/api/v1/channels', { params: options });
      return res.data;
    },

    /** `GET /api/v1/channels/popular` — list lives under `data`. */
    async popular(page = 1, limit = 12): Promise<PopularChannelsResponse> {
      const res = await http.get<PopularChannelsResponse>('/api/v1/channels/popular', {
        params: { page, limit },
      });
      return res.data;
    },

    /** `GET /api/v1/channels/handle/:handle` */
    async getByHandle(handle: string): Promise<Channel> {
      const res = await http.get<ChannelResponse>(`/api/v1/channels/handle/${handle}`);
      return res.data.channel;
    },

    /** `GET /api/v1/channels/:channelId/videos` */
    async getVideos(channelId: string | number, page = 1, limit = 12): Promise<PaginatedEnvelope<Video>> {
      const res = await http.get<PaginatedEnvelope<Video>>(
        `/api/v1/channels/${channelId}/videos`,
        { params: { page, limit } }
      );
      return res.data;
    },

    /** `GET /api/v1/channels/subscribed` (auth) — the signed-in user's subscriptions. */
    async subscribed(page = 1, limit = 24): Promise<SubscribedChannelsResponse> {
      const res = await http.get<SubscribedChannelsResponse>('/api/v1/channels/subscribed', {
        params: { page, limit },
      });
      return res.data;
    },

    /** `GET /api/v1/channels/my` (auth) — the channels the signed-in person owns, newest first. */
    async mine(page = 1, limit = 50): Promise<Channel[]> {
      const res = await http.get<SuccessEnvelope<Channel[]>>('/api/v1/channels/my', { params: { page, limit, sort: 'createdAt' } });
      return res.data.data;
    },

    /** `POST /api/v1/channels/:channelId/subscribe` (auth). Takes the channel's number; a handle is refused. */
    async subscribe(channelId: string | number): Promise<void> {
      await http.post(`/api/v1/channels/${channelId}/subscribe`, {});
    },

    /** `POST /api/v1/channels/:channelId/unsubscribe` (auth). Takes the channel's number; a handle is refused. */
    async unsubscribe(channelId: string | number): Promise<void> {
      await http.post(`/api/v1/channels/${channelId}/unsubscribe`, {});
    },
  };
}

export type ChannelsApi = ReturnType<typeof createChannelsApi>;
