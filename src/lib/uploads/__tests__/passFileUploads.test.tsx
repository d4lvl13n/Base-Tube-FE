import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as api from '../../../api/passSpaceCreator';
import type { CreatorFile, CreatorFiles } from '../../../types/passSpace';
import { queryKeys } from '../../../utils/queryKeys';
import { cancelPassUpload, retryPassFile, sendPassFiles, usePassUploads } from '../passFileUploads';
import { putPart } from '../putPart';

jest.mock('../../../api/passSpaceCreator');
jest.mock('../putPart', () => ({ putPart: jest.fn() }));
// The waits between two tries are not what is tested.
jest.mock('@basetube/api', () => ({ abortableSleep: () => Promise.resolve() }));

const server = api as jest.Mocked<typeof api>;
const put = putPart as jest.Mock;
const refused = (status: number, code: string) => ({ response: { status, data: { error: { code, message: code } } } });
const line = (over: Partial<CreatorFile> = {}): CreatorFile => ({
  id: 'f1', kind: 'file', name: 'The course', fileName: 'course_v2.zip', description: 'All of it', sizeBytes: 10, extension: 'zip', videoId: null, status: 'uploading', url: null, downloads: 0, replacement: null, canRemove: true, addedAt: '2026-01-01', ...over,
});
/** Parts of 4 bytes: a file of 10 has three. */
const addresses = (set: string, expiresAt = '2999-01-01') => ({ partBytes: 4, expiresAt, parts: [1, 2, 3].map((partNumber) => ({ partNumber, url: `${set}/${partNumber}` })) });
const listOf = (files: CreatorFile[]): CreatorFiles => ({ files, usage: { items: files.length, bytes: 0 }, limits: { items: 20, bytesPerFile: 1, bytesPerPass: 1, extensions: ['zip'] } });
const course = () => new File(['0123456789'], 'Course.zip');
const urls = () => put.mock.calls.map(([url]) => url);

let client: QueryClient;
const watch = () => renderHook(() => usePassUploads('gold'), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> }).result;
const known = () => client.getQueryData<CreatorFiles>(queryKeys.passSpaceCreator.files('gold'))!.files;

beforeEach(() => {
  jest.resetAllMocks();
  client = new QueryClient();
  client.setQueryData(queryKeys.passSpaceCreator.files('gold'), listOf([]));
  put.mockImplementation(async (url: string) => `tag-${url}`);
  server.addPassFile.mockResolvedValue({ file: line(), upload: addresses('a') });
  server.completePassFile.mockResolvedValue({ file: line({ status: 'ready' }) });
  server.cancelPassFile.mockResolvedValue(listOf([]));
  server.removePassFile.mockResolvedValue(listOf([]));
});
afterEach(() => client.clear());

it('sends a file in parts, again for the one that failed, and gives every receipt', async () => {
  let lost = false;
  put.mockImplementation(async (url: string) => {
    if (url === 'a/2' && !lost) { lost = true; throw Object.assign(new Error('lost'), { status: null }); }
    return `tag-${url}`;
  });
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await waitFor(() => expect(uploads.current).toHaveLength(0));
  expect(server.addPassFile).toHaveBeenCalledWith('gold', { name: 'The course', description: 'All of it', fileName: 'course_v2.zip', sizeBytes: 10 });
  expect(urls().sort()).toEqual(['a/1', 'a/2', 'a/2', 'a/3']);
  expect(put.mock.calls.find(([url]) => url === 'a/3')![1].size).toBe(2);
  expect(server.completePassFile).toHaveBeenCalledWith('gold', 'f1', { parts: [1, 2, 3].map((partNumber) => ({ partNumber, etag: `tag-a/${partNumber}` })) });
  expect(known()[0].status).toBe('ready');
});

it('asks for new addresses once when the storage refuses the old ones', async () => {
  put.mockImplementation(async (url: string) => {
    if (url.startsWith('a/')) throw Object.assign(new Error('expired'), { status: 403 });
    return `tag-${url}`;
  });
  server.signPassFileParts.mockResolvedValue({ upload: addresses('b') });
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await waitFor(() => expect(uploads.current).toHaveLength(0));
  expect(server.signPassFileParts).toHaveBeenCalledTimes(1);
  expect(server.completePassFile).toHaveBeenCalledTimes(1);
});

it('sends only what is missing when it is tried again', async () => {
  let down = true;
  put.mockImplementation(async (url: string) => {
    if (url === 'a/3' && down) throw Object.assign(new Error('lost'), { status: null });
    return `tag-${url}`;
  });
  server.signPassFileParts.mockResolvedValue({ upload: addresses('b') });
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await waitFor(() => expect(uploads.current[0]?.state).toBe('failed'));
  expect(server.completePassFile).not.toHaveBeenCalled();
  down = false;
  put.mockClear();
  act(() => retryPassFile(uploads.current[0].id));
  await waitFor(() => expect(uploads.current).toHaveLength(0));
  expect(urls()).toEqual(['b/3']);
  expect(server.addPassFile).toHaveBeenCalledTimes(1);
});

it('finishes again when the storage did not answer, and never offers a refused file again', async () => {
  server.completePassFile.mockRejectedValueOnce(refused(503, 'STORAGE_UNAVAILABLE')).mockRejectedValueOnce(refused(400, 'FILE_TYPE_REFUSED'));
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await waitFor(() => expect(uploads.current[0]?.state).toBe('failed'));
  expect(server.completePassFile).toHaveBeenCalledTimes(2);
  expect(uploads.current[0].canRetry).toBe(false);
  // Its line is no longer an open upload: the server says so, and the failed line goes.
  server.cancelPassFile.mockRejectedValue(refused(409, 'UPLOAD_NOT_FOUND'));
  server.getPassFiles.mockResolvedValue(listOf([line({ status: 'failed' })]));
  await act(() => cancelPassUpload(uploads.current[0].id));
  expect(server.removePassFile).toHaveBeenCalledWith('gold', 'f1');
  expect(uploads.current).toHaveLength(0);
});

it('stops an upload here and on the server, and asks before the tab closes while one runs', async () => {
  const leaving = () => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; };
  put.mockImplementation((_url: string, _part: Blob, _sent: unknown, signal: AbortSignal) => new Promise((_resolve, reject) => { signal.addEventListener('abort', () => reject(new Error('aborted'))); }));
  const uploads = watch();
  expect(leaving()).toBe(false);
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await waitFor(() => expect(put).toHaveBeenCalledTimes(3));
  expect(leaving()).toBe(true);
  await act(() => cancelPassUpload(uploads.current[0].id));
  expect(uploads.current).toHaveLength(0);
  expect(server.cancelPassFile).toHaveBeenCalledWith('gold', 'f1');
  expect(server.completePassFile).not.toHaveBeenCalled();
  expect(known()).toHaveLength(0);
  expect(leaving()).toBe(false);
});

it('closes on the server an upload that was cancelled while it was being opened', async () => {
  let open: (value: Awaited<ReturnType<typeof api.addPassFile>>) => void = () => undefined;
  server.addPassFile.mockReturnValue(new Promise((resolve) => { open = resolve; }));
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip', name: 'The course', description: 'All of it' }]));
  await act(() => cancelPassUpload(uploads.current[0].id));
  expect(server.cancelPassFile).not.toHaveBeenCalled();
  await act(async () => open({ file: line(), upload: addresses('a') }));
  await waitFor(() => expect(server.cancelPassFile).toHaveBeenCalledWith('gold', 'f1'));
  expect(put).not.toHaveBeenCalled();
});

it('puts a new file in the place of another, and never says so when the old one stayed', async () => {
  const old = line({ status: 'ready', fileName: 'old.zip', sizeBytes: 7 });
  client.setQueryData(queryKeys.passSpaceCreator.files('gold'), listOf([old]));
  server.replacePassFile.mockResolvedValue({ file: { ...old, replacement: { fileName: 'course_v2.zip', sizeBytes: 10, startedAt: '2026-01-01' } }, upload: addresses('a') });
  // Stopped in another tab meanwhile: the server answers with the file that is still there.
  server.completePassFile.mockResolvedValueOnce({ file: old });
  const uploads = watch();
  act(() => sendPassFiles(client, 'gold', [{ file: course(), fileName: 'course_v2.zip' }], 'f1'));
  await waitFor(() => expect(uploads.current[0]?.state).toBe('failed'));
  act(() => retryPassFile(uploads.current[0].id));
  await waitFor(() => expect(uploads.current).toHaveLength(0));
  expect(server.replacePassFile.mock.calls).toEqual([['gold', 'f1', { fileName: 'course_v2.zip', sizeBytes: 10 }], ['gold', 'f1', { fileName: 'course_v2.zip', sizeBytes: 10 }]]);
  expect(server.addPassFile).not.toHaveBeenCalled();
  expect(server.removePassFile).not.toHaveBeenCalled();
  expect(known().map(({ fileName }) => fileName)).toEqual(['course_v2.zip']);
});
