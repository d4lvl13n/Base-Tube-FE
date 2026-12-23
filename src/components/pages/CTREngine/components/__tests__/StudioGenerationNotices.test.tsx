import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../../../../api/thumbnailStudio';
import { operationId, projectId, studioOperation } from '../../../../../tests/fixtures/studio';
import { followGeneration, generationProgress, GENERATION_TTL, pendingGenerations } from '../../../../../utils/studioGeneration';
import { studioOperationKey } from '../../../../../hooks/useStudioOperation';
import { StudioGenerationNotices } from '../studio/StudioGenerationNotices';

const account = 'clerk:alice';
jest.mock('../../../../../hooks/useStudioAccount', () => ({ useStudioAccountState: () => ({ account: 'clerk:alice', resolved: true }) }));
jest.mock('../../../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { operation: jest.fn(), quote: jest.fn(), start: jest.fn() } }));
jest.mock('../../../../../hooks/useStudioBalance', () => ({ notifyStudioUsageChanged: jest.fn() }));
jest.mock('../../../../../hooks/useStudioProject', () => ({ invalidateStudioProjectLists: jest.fn() }));
jest.mock('../../../../../hooks/useStudioCapabilities', () => ({}));

const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const path = `/ai-thumbnails/projects/${projectId}`;
const running = studioOperation({ state: 'running', startedAt: '2026-09-26T10:00:00Z' });
const item = running.items[0];
running.items = [{ ...item, state: 'succeeded' }, { ...item, id: 'item-two', state: 'finalizing' }];
const done = { ...running, state: 'succeeded' as const, items: running.items.map(entry => ({ ...entry, state: 'succeeded' as const })) };
let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
});
afterEach(() => client.clear());
function open(location = '/ai-thumbnails/gallery') {
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[location]}><StudioGenerationNotices /></MemoryRouter></QueryClientProvider>);
}

it('reads only this tab’s accepted generation, reports actual results and returns without replaying it', async () => {
  api.operation.mockResolvedValue(running);
  followGeneration('clerk:bob', 'private', 'private');
  followGeneration(account, projectId, operationId);
  open();
  expect(await screen.findByText('1 of 2 thumbnails ready')).toBeVisible();
  expect(screen.getByRole('link')).toHaveAttribute('href', path);
  expect(api.operation).toHaveBeenCalledTimes(1);
  api.operation.mockResolvedValue(done);
  await act(async () => { await client.invalidateQueries({ queryKey: studioOperationKey(operationId, account) }); });
  fireEvent.click(await screen.findByRole('link', { name: /Your thumbnails are ready/ }));
  await waitFor(() => expect(pendingGenerations(account)).toEqual([]));
  expect(pendingGenerations('clerk:bob')).toHaveLength(1);
  expect(api.operation).toHaveBeenCalledTimes(2);
  expect(api.start).not.toHaveBeenCalled();
  expect(api.quote).not.toHaveBeenCalled();
});

it('does not duplicate polling on the project or resurface results already seen there', async () => {
  followGeneration(account, projectId, operationId);
  open(path);
  expect(api.operation).not.toHaveBeenCalled();
  act(() => { client.setQueryData(studioOperationKey(operationId, account), done); });
  await waitFor(() => expect(pendingGenerations(account)).toHaveLength(0));
  expect(screen.queryByRole('status')).toBeNull();
});

it('stops tracking dismissed generations and never polls expired or unrelated jobs', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() - GENERATION_TTL);
  followGeneration(account, projectId, operationId);
  clock.mockRestore();
  followGeneration('anonymous', projectId, operationId);
  open();
  expect(api.operation).not.toHaveBeenCalled();
  api.operation.mockResolvedValue(running);
  act(() => followGeneration(account, projectId, operationId));
  fireEvent.click(await screen.findByRole('button', { name: 'Dismiss' }));
  expect(screen.queryByRole('status')).toBeNull();
  expect(pendingGenerations(account)).toEqual([]);
  expect(generationProgress({ ...running, items: [{ ...item, action: 'edit' }] })).toBeNull();
});
