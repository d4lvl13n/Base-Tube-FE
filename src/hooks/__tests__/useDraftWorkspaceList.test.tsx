import { act, renderHook, waitFor } from '@testing-library/react';
import { queue } from '../../tests/fixtures/uploadDrafts';
import { useDraftWorkspace } from '../useDraftWorkspace';

const page = (nextCursor: string | null) => ({ items: [], nextCursor });

function open(list: jest.Mock) {
  type Options = Parameters<typeof useDraftWorkspace>[0];
  const options = { queue: queue(), recovery: undefined, storageNamespace: `test-${Math.random()}`, draftsApi: { list }, uploadsApi: {} } as unknown as Options;
  const view = renderHook(() => useDraftWorkspace(options));
  act(() => view.result.current.activate());
  return view;
}

describe('the list of drafts, when it could not be read', () => {
  it('is read again on request, and the error goes away', async () => {
    const list = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page(null));
    const { result } = open(list);
    await waitFor(() => expect(result.current.listError).toBe('Your drafts couldn’t be loaded. You only see the ones kept on this device.'));
    await act(() => result.current.retryList());
    expect(result.current.listError).toBeNull();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('continues from the page that failed', async () => {
    const list = jest.fn().mockResolvedValueOnce(page('second')).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(page(null));
    const { result } = open(list);
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    await act(() => result.current.loadMore());
    expect(result.current.listError).toBe('More drafts couldn’t be loaded.');
    await act(() => result.current.retryList());
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'second' }));
    expect(result.current.listError).toBeNull();
    expect(result.current.hasMore).toBe(false);
  });
});
