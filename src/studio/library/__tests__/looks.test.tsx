import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { thumbnailPackagingApi } from '../../../api/thumbnailPackaging';
import { LookPicker } from '../../brief/LookPicker';
import type { References } from '../../brief/useReferences';
import { TooltipProvider } from '../../ui';
import { SaveLook } from '../SaveLook';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/thumbnailPackaging', () => ({ thumbnailPackagingApi: { list: jest.fn(), save: jest.fn(), remove: jest.fn() } }));
const api = thumbnailPackagingApi as jest.Mocked<typeof thumbnailPackagingApi>;
const imageUrl = 'https://images.example/one.png';
const music = { id: 7, name: 'Music', imageUrl };

let client: QueryClient;
beforeEach(() => { jest.clearAllMocks(); client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }); });
afterEach(() => client.clear());
const show = (content: React.ReactNode) => render(<QueryClientProvider client={client}><TooltipProvider>{content}</TooltipProvider></QueryClientProvider>);
const references = (extra: Partial<References> = {}) => ({ references: [], busy: false, uploading: null, useSavedStyle: jest.fn(), add: jest.fn(), remove: jest.fn(), ...extra }) as unknown as References;

it('saves the look of the image shown under its name, and keeps the name when it fails', async () => {
  api.save.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(music);
  const done = jest.fn();
  show(<SaveLook imageUrl={imageUrl} onDone={done} />);
  const save = screen.getByRole('button', { name: 'Save look' });
  expect(save).toBeDisabled();
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: ' Music ' } });
  fireEvent.click(save);
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save this look. Try again.');
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(save);
  await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
  expect(api.save).toHaveBeenLastCalledWith(imageUrl, 'Music');
});

it('offers a look as soon as it is saved', async () => {
  api.list.mockResolvedValueOnce([music]).mockResolvedValue([music, { id: 8, name: 'Cooking', imageUrl }]);
  api.save.mockResolvedValue({ id: 8, name: 'Cooking', imageUrl });
  const picked = references();
  show(<><LookPicker references={picked} /><SaveLook imageUrl={imageUrl} onDone={() => undefined} /></>);
  expect(await screen.findByRole('button', { name: 'Music' })).toHaveAttribute('aria-pressed', 'false');
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Cooking' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save look' })); });
  fireEvent.click(await screen.findByRole('button', { name: 'Cooking' }));
  expect(picked.useSavedStyle).toHaveBeenCalledWith(8, expect.any(Function));
});

it('says that the saved looks did not load, changes nothing, and loads them on request', async () => {
  api.list.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([music]);
  const picked = references();
  show(<LookPicker references={picked} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('button', { name: 'Music' })).toBeEnabled();
  expect(picked.remove).not.toHaveBeenCalled();
  expect(picked.useSavedStyle).not.toHaveBeenCalled();
});
