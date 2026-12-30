import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { createBasetubeClient } from '../index';

it('reads the statistics of a channel at the addresses the server answers, without the envelope', async () => {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    return { data: { success: true, data: 'answer' }, status: 200, statusText: 'OK', headers: {}, config };
  };
  const { analytics, channels } = createBasetubeClient({ baseUrl: 'https://example.test', getToken: () => 'owner', adapter });
  const answers = [
    await channels.mine(),
    await analytics.growth(7, '30d'),
    await analytics.watchTime(7, 'all'),
    await analytics.videos(7, { period: '7d', limit: 5 }),
    await analytics.topComments(7, 'all'),
  ];
  expect(answers).toEqual(Array(5).fill('answer'));
  expect(requests.map(({ url, params }) => [url, params])).toEqual([
    ['/api/v1/channels/my', { page: 1, limit: 50, sort: 'createdAt' }],
    ['/api/v1/analytics/channels/7/growth', { period: '30d' }],
    ['/api/v1/analytics/channels/7/watch-hours', { period: 'all' }],
    ['/api/v1/creators/channels/7/videos/performance', { period: '7d', sort_by: 'views', order: 'desc', page: 1, limit: 5 }],
    ['/api/v1/creators/channels/7/comments/top', { period: 'all', limit: 5 }],
  ]);
});
