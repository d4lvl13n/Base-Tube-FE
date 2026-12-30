import { AxiosAdapter, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { createBasetubeClient } from '../index';

const answering = (status: number, data: unknown) => {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async config => {
    requests.push(config);
    const response = { data, status, statusText: '', headers: {}, config };
    if (status >= 400) throw new AxiosError('refused', undefined, config, null, response);
    return response;
  };
  return { requests, client: createBasetubeClient({ baseUrl: 'https://example.test', getToken: () => 'my-token', adapter }) };
};

it('asks for the deletion of the signed-in account, with time for the server to erase it all', async () => {
  const { requests, client } = answering(200, { success: true });
  await client.profile.deleteAccount();
  expect(requests[0].method).toBe('delete');
  expect(requests[0].url).toBe('/api/v1/profile');
  expect(requests[0].headers.get('Authorization')).toBe('Bearer my-token');
  expect(requests[0].timeout).toBeGreaterThanOrEqual(60_000);
});

it('leaves the request for a fresh identity check readable by the app', async () => {
  const body = { clerk_error: { type: 'forbidden', reason: 'reverification-error' } };
  const { client } = answering(403, body);
  await expect(client.profile.deleteAccount()).rejects.toMatchObject({ response: { status: 403, data: body } });
});
