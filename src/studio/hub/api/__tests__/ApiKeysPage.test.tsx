import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ApiKeysPage from '../ApiKeysPage';
import { createApiKey, listApiKeys, revokeApiKey, type ApiKeyView } from '../../../../api/apiKeys';

jest.mock('../../../../api/apiKeys', () => ({ listApiKeys: jest.fn(), createApiKey: jest.fn(), revokeApiKey: jest.fn() }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [{ id: 1, name: 'First channel' }, { id: 2, name: 'Second channel' }] }) }));

const SECRET = 'bt_live_only-shown-once';
const apiKey = (id: string, over: Partial<ApiKeyView> = {}): ApiKeyView => ({
  id, name: `Key ${id}`, prefix: `bt_live_${id}`, scopes: ['videos:upload', 'videos:read'], channelId: null, status: 'active',
  createdAt: '2026-01-02T00:00:00.000Z', lastUsedAt: null, expiresAt: null, revokedAt: null, ...over,
});
const answer = (keys: ApiKeyView[], over: object = {}) => ({
  keys, activeKeys: keys.filter(({ status }) => status === 'active').length, maxActiveKeys: 10,
  scopes: [], defaultScopes: ['videos:upload', 'videos:read'],
  dailyUploads: { limit: 50, used: 3, remaining: 47, resetsAt: '2026-01-03T00:00:00.000Z' }, ...over,
});
const refusal = (status: number, message: string, code?: string) => Object.assign(new Error('Request failed'), { isAxiosError: true, response: { status, data: { error: { message, code } } } });

let client: QueryClient;
const show = () => render(<QueryClientProvider client={client}><MemoryRouter><ApiKeysPage /></MemoryRouter></QueryClientProvider>);
const row = (name: string) => screen.getByText(name).closest('tr') as HTMLElement;
const openForm = async () => {
  await screen.findByText('Key a');
  fireEvent.click(screen.getByRole('button', { name: 'Create API key' }));
  return screen.findByRole('dialog', { name: 'Create API key' });
};
const submit = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: 'Create API key' }));

beforeEach(() => {
  jest.clearAllMocks();
  (listApiKeys as jest.Mock).mockResolvedValue(answer([apiKey('a'), apiKey('b', { channelId: 2 }), apiKey('c', { channelId: 9 })]));
  (createApiKey as jest.Mock).mockResolvedValue({ key: SECRET, apiKey: apiKey('new') });
  (revokeApiKey as jest.Mock).mockResolvedValue(apiKey('a', { status: 'revoked' }));
  client = new QueryClient();
  // A failure is shown at once: the request's own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('the list', () => {
  it('shows what each key may do, where, and when it was last used', async () => {
    show();
    await screen.findByText('Key a');
    expect(screen.getByRole('table', { name: 'API keys' })).toBeInTheDocument();
    expect(row('Key a')).toHaveTextContent('bt_live_a…');
    expect(row('Key a')).toHaveTextContent('Add, See');
    expect(row('Key a')).toHaveTextContent('All channels');
    expect(row('Key a')).toHaveTextContent('Never');
    expect(row('Key b')).toHaveTextContent('Second channel');
    expect(row('Key c')).toHaveTextContent('Channel 9');
  });

  it('keeps the keys that ended apart, without a button', async () => {
    (listApiKeys as jest.Mock).mockResolvedValue(answer([apiKey('a'), apiKey('old', { status: 'revoked' }), apiKey('late', { status: 'expired' })]));
    show();
    await screen.findByText('Key a');
    expect(row('Key old')).toHaveTextContent('Revoked');
    expect(row('Key late')).toHaveTextContent('Expired');
    expect(row('Key old')).not.toBeVisible();
    fireEvent.click(screen.getByText('Revoked and expired API keys'));
    expect(row('Key old')).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Revoke/ })).toHaveLength(1);
  });

  it('says there is no key, with the button that makes one', async () => {
    (listApiKeys as jest.Mock).mockResolvedValue(answer([]));
    show();
    expect(await screen.findByText('No active API key')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Create API key' })).toHaveLength(1);
  });

  it('never shows a failed request as an empty list, and tries again', async () => {
    (listApiKeys as jest.Mock).mockRejectedValueOnce(refusal(500, ''));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your API keys. Check your connection, then try again.');
    expect(screen.queryByText('No active API key')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create API key' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Key a')).toBeInTheDocument();
  });

  it('gives the two commands and today’s count', async () => {
    show();
    await screen.findByText('Key a');
    expect(screen.getByLabelText('Command to sign in')).toHaveValue('npx basetube login');
    expect(screen.getByLabelText('Command to add a video')).toHaveValue('npx basetube upload video.mp4 --title "My video"');
    expect(screen.getByLabelText('API address')).toHaveValue('https://api.base.tube/v1');
    expect(screen.getByText('3 of 50')).toBeInTheDocument();
  });

  it('creates no key over the limit, and says how to make room', async () => {
    (listApiKeys as jest.Mock).mockResolvedValue(answer([apiKey('a'), apiKey('b')], { maxActiveKeys: 2 }));
    show();
    expect(await screen.findByText('You have 2 active API keys, the most allowed. Revoke one to create another.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create API key' })).toBeDisabled();
  });
});

describe('a new key', () => {
  it('needs a name and a permission, and starts from the server’s permissions', async () => {
    show();
    const dialog = await openForm();
    const create = within(dialog).getByRole('button', { name: 'Create API key' });
    expect(create).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: '  ' } });
    expect(create).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Export' } });
    expect(create).toBeEnabled();
    expect(within(dialog).getByRole('checkbox', { name: 'Add videos' })).toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'Delete videos' })).not.toBeChecked();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Add videos' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'See videos' }));
    expect(create).toBeDisabled();
  });

  it('sends the name, the channel and the permissions chosen', async () => {
    show();
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: ' Export ' } });
    fireEvent.click(within(dialog).getByRole('combobox', { name: 'Channel' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Second channel' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Edit videos' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Add videos' }));
    submit(dialog);
    await waitFor(() => expect(createApiKey).toHaveBeenCalledWith({ name: 'Export', scopes: ['videos:read', 'videos:write'], channelId: 2 }));
  });

  it('shows the key once: Escape does not lose it, and it is gone once copied', async () => {
    const { baseElement } = show();
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Export' } });
    submit(dialog);
    const issued = await screen.findByRole('dialog', { name: 'Copy your API key' });
    expect(within(issued).getByLabelText('API key')).toHaveValue(SECRET);
    await waitFor(() => expect(within(issued).getByLabelText('API key')).toHaveFocus());
    expect(within(issued).getByRole('button', { name: /^Copy api key$/i })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.getByLabelText('API key')).toHaveValue(SECRET);

    fireEvent.click(within(issued).getByRole('button', { name: 'I copied the API key' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const again = await openForm();
    expect(within(again).getByLabelText('Name')).toHaveValue('');
    expect(baseElement.innerHTML).not.toContain(SECRET);
    expect(JSON.stringify(client.getQueryCache().getAll().map(({ state }) => state))).not.toContain(SECRET);
  });

  it('keeps the form when the server refuses, and says what to do', async () => {
    (createApiKey as jest.Mock).mockRejectedValue(refusal(409, 'An account can have at most 10 active keys.', 'API_KEY_LIMIT_REACHED'));
    show();
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Export' } });
    submit(dialog);
    expect(await within(dialog).findByText('You have the most API keys allowed. Revoke one, then create another.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Export');
  });
});

describe('revoking a key', () => {
  it('asks first, names the key, then reads the list again', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Revoke Key a' }));
    const question = await screen.findByRole('alertdialog', { name: 'Revoke “Key a”?' }).catch(() => screen.findByRole('dialog', { name: 'Revoke “Key a”?' }));
    expect(question).toHaveTextContent('Everything that uses this key stops working at once.');
    expect(revokeApiKey).not.toHaveBeenCalled();
    fireEvent.click(within(question).getByRole('button', { name: 'Revoke API key' }));
    await waitFor(() => expect(revokeApiKey).toHaveBeenCalledWith('a'));
    await waitFor(() => expect(listApiKeys).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(question).not.toBeInTheDocument());
  });

  it('stays open and says so when it fails', async () => {
    (revokeApiKey as jest.Mock).mockRejectedValue(refusal(500, ''));
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Revoke Key a' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Revoke API key' }));
    expect(await screen.findByText('Couldn’t revoke the API key. Try again.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revoke API key' })).toBeEnabled();
  });
});
