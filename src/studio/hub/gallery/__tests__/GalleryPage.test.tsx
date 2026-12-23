import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GalleryPage from '../GalleryPage';
import { thumbnailApi } from '../../../../api/thumbnail';
import { toast } from '../../../ui';

jest.mock('../../../../api/thumbnail', () => ({ thumbnailApi: { getThumbnailGallery: jest.fn(), getThumbnailById: jest.fn(), downloadThumbnail: jest.fn() } }));

const list = thumbnailApi.getThumbnailGallery as jest.Mock;
const one = thumbnailApi.getThumbnailById as jest.Mock;
const file = thumbnailApi.downloadThumbnail as jest.Mock;

const item = (id: string, over: object = {}) => ({ id, model: 'm', quality: 'high', style: '', size: '1536x864', isUsed: false, downloadCount: 0, createdAt: '2026-01-02T00:00:00.000Z', thumbnailUrl: `https://images.test/${id}.webp`, channelHandle: `maker-${id}`, ...over });
const page = (ids: string[], over: object = {}) => ({ count: ids.length, thumbnails: ids.map((id) => item(id)), limit: 24, offset: 0, hasMore: false, ...over });

let client: QueryClient;
let router: ReturnType<typeof createMemoryRouter>;
const show = (address = '/thumbnail-gallery') => {
  router = createMemoryRouter([{ path: '/thumbnail-gallery', element: <GalleryPage /> }], { initialEntries: [address] });
  return render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
};
const address = () => router.state.location.search;
const wall = () => screen.findByRole('list', { name: 'Thumbnails' });
const lastSearch = () => list.mock.calls[list.mock.calls.length - 1][0];

beforeEach(() => {
  jest.clearAllMocks();
  list.mockResolvedValue(page(['aa', 'bb', 'cc']));
  one.mockImplementation((id: string) => Promise.resolve(item(id, { username: `Maker ${id}`, usedInVideoId: id === 'aa' ? 77 : null })));
  file.mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
  client = new QueryClient();
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('the wall', () => {
  it('shows the newest thumbnails first, each one a link', async () => {
    show();
    const links = within(await wall()).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['aa', 'bb', 'cc'].map((id) => `/thumbnail-gallery?thumbnail=${id}`));
    expect(within(links[0]).getByRole('img', { name: 'Thumbnail by maker-aa' })).toBeInTheDocument();
    expect(lastSearch()).toMatchObject({ sort: 'created_at', order: 'desc', offset: 0 });
    expect(lastSearch().used).toBeUndefined();
  });

  it('opens on the search, the filter and the order of its address', async () => {
    show('/thumbnail-gallery?q=cat&show=used&order=downloads');
    await wall();
    expect(lastSearch()).toMatchObject({ search: 'cat', used: true, sort: 'download_count', order: 'desc' });
    expect(screen.getByRole('searchbox', { name: 'Search thumbnails' })).toHaveValue('cat');
    expect(screen.getByRole('button', { name: /Filter thumbnails: Used for a video, most downloaded first/ })).toBeInTheDocument();
  });

  it('keeps the search in the address, and what is shown while the answer is on its way', async () => {
    show();
    await wall();
    let send!: (value: unknown) => void;
    list.mockReturnValue(new Promise((resolve) => { send = resolve; }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search thumbnails' }), { target: { value: 'dog' } });
    await waitFor(() => expect(address()).toBe('?q=dog'));
    await waitFor(() => expect(lastSearch().search).toBe('dog'));
    expect(within(screen.getByRole('list', { name: 'Thumbnails' })).getAllByRole('link')).toHaveLength(3);
    await act(async () => send(page(['dd'])));
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'Thumbnails' })).getAllByRole('link')).toHaveLength(1));
  });

  it('filters and orders from one menu', async () => {
    show();
    await wall();
    const open = () => fireEvent.keyDown(screen.getByRole('button', { name: /Filter thumbnails/ }), { key: 'Enter' });
    open();
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Not used yet' }));
    await waitFor(() => expect(address()).toBe('?show=unused'));
    await waitFor(() => expect(lastSearch().used).toBe(false));
    open();
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Oldest first' }));
    await waitFor(() => expect(address()).toBe('?show=unused&order=oldest'));
    await waitFor(() => expect(lastSearch()).toMatchObject({ sort: 'created_at', order: 'asc' }));
  });

  it('shows more from a button, and says when it could not', async () => {
    list.mockResolvedValueOnce(page(['aa'], { hasMore: true })).mockRejectedValueOnce(new Error('Network Error')).mockResolvedValue(page(['bb'], { offset: 24 }));
    show();
    await wall();
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load the thumbnails.');
    expect(within(await wall()).getAllByRole('link')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'Thumbnails' })).getAllByRole('link')).toHaveLength(2));
    expect(lastSearch().offset).toBe(24);
  });

  it('reads more by itself when the end is near', async () => {
    const seen: IntersectionObserverCallback[] = [];
    const original = global.IntersectionObserver;
    global.IntersectionObserver = class { constructor(callback: IntersectionObserverCallback) { seen.push(callback); } observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
    list.mockResolvedValueOnce(page(['aa'], { hasMore: true })).mockResolvedValue(page(['bb'], { offset: 24 }));
    show();
    await wall();
    await act(async () => seen[seen.length - 1]([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'Thumbnails' })).getAllByRole('link')).toHaveLength(2));
    global.IntersectionObserver = original;
  });

  it('tells an empty gallery, a search without a match and a failure apart', async () => {
    list.mockResolvedValue(page([]));
    const { unmount } = show();
    expect(await screen.findByText('No thumbnails yet')).toBeInTheDocument();
    unmount();

    show('/thumbnail-gallery?q=zzz');
    expect(await screen.findByText('No thumbnail matches')).toBeInTheDocument();
    list.mockResolvedValue(page(['aa']));
    client.clear();
    fireEvent.click(screen.getByRole('button', { name: 'Show all thumbnails' }));
    expect(within(await wall()).getAllByRole('link')).toHaveLength(1);
    expect(address()).toBe('');
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''));
  });

  it('never shows a failed request as an empty gallery', async () => {
    list.mockRejectedValueOnce(new Error('Network Error'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load the thumbnails. Check your connection, then try again.');
    expect(screen.queryByText('No thumbnails yet')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await wall()).toBeInTheDocument();
  });

  it('asks once for a new address when an image’s own stopped working', async () => {
    show();
    const image = within(await wall()).getByRole('img', { name: 'Thumbnail by maker-aa' });
    fireEvent.error(image.tagName === 'IMG' ? image : image.querySelector('img')!);
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });
});

describe('a thumbnail up close', () => {
  it('opens in the address, goes to the next one, and Back closes it', async () => {
    show();
    fireEvent.click(within(await wall()).getAllByRole('link')[0]);
    const dialog = await screen.findByRole('dialog');
    expect(address()).toBe('?thumbnail=aa');
    expect(within(dialog).getByLabelText('Link to this thumbnail')).toHaveValue(`${window.location.origin}/thumbnail-gallery?thumbnail=aa`);
    expect(await within(dialog).findByRole('link', { name: 'Maker aa' })).toHaveAttribute('href', '/channel/maker-aa');
    expect(within(dialog).getByRole('link', { name: 'View video' })).toHaveAttribute('href', '/video/77');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => expect(address()).toBe('?thumbnail=bb'));
    expect(await within(dialog).findByRole('link', { name: 'Maker bb' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('link', { name: 'View video' })).not.toBeInTheDocument();
    await act(async () => { await router.navigate(-1); });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).toBe('');
  });

  it('opens from a shared link, even further than what is loaded', async () => {
    show('/thumbnail-gallery?thumbnail=zz');
    const dialog = await screen.findByRole('dialog');
    expect(one).toHaveBeenCalledWith('zz');
    expect(within(dialog).getByRole('heading', { name: 'Thumbnail by maker-zz' })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Close/ }));
    await waitFor(() => expect(address()).toBe(''));
  });

  it('opens a link shared with the image’s number, at its place in the wall', async () => {
    one.mockResolvedValue(item('bb'));
    show('/thumbnail-gallery?thumbnail=7');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Thumbnail by maker-bb' })).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Next image' })).toBeEnabled());
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next image' }));
    await waitFor(() => expect(address()).toBe('?thumbnail=cc'));
  });

  it('says a shared thumbnail can’t be opened, and shows the gallery', async () => {
    one.mockRejectedValue(new Error('Request failed with status code 404'));
    const said = jest.spyOn(toast, 'error').mockReturnValue('');
    show('/thumbnail-gallery?thumbnail=zz');
    await waitFor(() => expect(said).toHaveBeenCalledWith('Couldn’t open this thumbnail. It may have been removed.'));
    await waitFor(() => expect(address()).toBe(''));
    expect(await wall()).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    said.mockRestore();
  });

  it('keeps the image when only its details fail', async () => {
    one.mockRejectedValue(new Error('Network Error'));
    show('/thumbnail-gallery?thumbnail=aa');
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Couldn’t load who made it.')).toBeInTheDocument();
    expect(address()).toBe('?thumbnail=aa');
  });

  it('downloads the file with its own type', async () => {
    const names: string[] = [];
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function save(this: HTMLAnchorElement) { names.push(this.download); });
    URL.createObjectURL = jest.fn(() => 'blob:x');
    URL.revokeObjectURL = jest.fn();
    show('/thumbnail-gallery?thumbnail=aa');
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download' }));
    await waitFor(() => expect(names).toEqual(['thumbnail-aa.png']));
    expect(file).toHaveBeenCalledWith('aa');
    click.mockRestore();
  });

  it('says a download failed, and lets it be tried again', async () => {
    file.mockRejectedValue(new Error('Network Error'));
    show('/thumbnail-gallery?thumbnail=aa');
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download' }));
    expect(await within(dialog).findByText('Couldn’t download this thumbnail. Try again.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Download' })).toBeEnabled();
  });
});
