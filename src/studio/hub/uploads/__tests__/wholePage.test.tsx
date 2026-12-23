import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { draft, queue, workspace } from '../../../../tests/fixtures/uploadDrafts';
import UploadsPage from '../UploadsPage';

const mockWorkspace = jest.fn();
const mockQueue = jest.fn();
jest.mock('../../../../contexts/DraftWorkspaceContext', () => ({ useDraftWorkspaceContext: () => mockWorkspace() }));
jest.mock('../../../../contexts/UploadQueueContext', () => ({ useUploadQueueContext: () => mockQueue(), useUploadSession: () => ({ requestSignIn: jest.fn() }), useOptionalUploadSession: () => null }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => {
  const channel = { id: 1, name: 'Base Tube' };
  return { useChannelSelection: () => ({ channels: [channel], selectedChannel: channel, selectedChannelId: '1' }) };
});

/** Nothing of the page is replaced here: its parts, the text editor and the AI steps are the real ones. */
it.each([1440, 375])('opens a draft at %i px wide, changes nothing by itself, and keeps an AI step in the address', async (width) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  const api = workspace({ items: [draft({ record: { desired: { title: 'Trip', description: '<p>Sea</p>', tags: null } } })] });
  mockWorkspace.mockReturnValue(api);
  mockQueue.mockReturnValue(queue());
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })}>
      <MemoryRouter initialEntries={['/creator-hub/uploads/d1']}><Routes><Route path="/creator-hub/uploads/:draftId" element={<UploadsPage />} /></Routes></MemoryRouter>
    </QueryClientProvider>,
  );

  expect(await screen.findByRole('textbox', { name: 'Description' }, { timeout: 8000 })).toHaveTextContent('Sea');
  expect(api.edit).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();

  fireEvent.click(screen.getByRole('button', { name: 'Create with AI' }));
  expect(screen.getByRole('heading', { name: 'Create a thumbnail' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  fireEvent.click(screen.getByRole('button', { name: 'Write with AI' }));
  expect(screen.getByRole('heading', { name: 'Write the description with AI' })).toHaveFocus();
}, 15_000);
