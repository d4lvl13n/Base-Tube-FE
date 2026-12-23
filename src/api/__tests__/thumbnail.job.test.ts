import { thumbnailApi } from '../thumbnail';
import api from '../index';
jest.mock('../index', () => ({ __esModule: true, default: { get: jest.fn() } }));

it('reads a job at the address the server really has', async () => {
  const job = { jobId: 'a1', status: 'processing' };
  (api.get as jest.Mock).mockResolvedValue({ data: { success: true, data: job } });
  const { signal } = new AbortController();
  await expect(thumbnailApi.getThumbnailJob('a1', signal)).resolves.toBe(job);
  expect(api.get).toHaveBeenCalledWith('/api/v1/thumbnails/thumbnail/jobs/a1', expect.objectContaining({ signal }));
});
