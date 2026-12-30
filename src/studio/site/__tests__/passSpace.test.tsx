import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { Pass } from '../../../types/pass';
import type { DiscussionMessage, DiscussionThread, PassSpace } from '../../../types/passSpace';
import { PassCard } from '../../profile/passes/PassCard';
import PassWatchPage from '../pass/PassWatchPage';
import { SaleDetails } from '../pass/SaleDetails';

// The network, and what stands around the page. Everything else is the real code.
type Answer = (body: any, params: any) => unknown;
const mockNetwork = { routes: {} as Record<string, Answer>, calls: [] as Array<{ route: string; body: any }> };
jest.mock('../../../api', () => {
  const ask = (method: string) => async (url: string, body?: any, config?: any) => {
    const route = `${method} ${url}`;
    mockNetwork.calls.push({ route, body: method === 'GET' ? body?.params : body });
    const answer = mockNetwork.routes[route];
    if (!answer) throw { response: { status: 404, data: {} } };
    return { data: { success: true, data: await answer(body, config?.params ?? body?.params) } };
  };
  return { __esModule: true, default: { get: ask('GET'), post: ask('POST'), put: ask('PUT'), patch: ask('PATCH'), delete: ask('DELETE') } };
});
let mockSignedIn = true;
jest.mock('@clerk/clerk-react', () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: mockSignedIn }), useUser: () => ({ isLoaded: true, user: mockSignedIn ? { id: 'me' } : null }) }));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: false, isRestoring: false, user: null }) }));
jest.mock('../pass/AfterPass', () => ({ AfterPass: () => null }));
jest.mock('../Dock', () => ({ Dock: () => null }));
jest.mock('../../../contexts/wallet/WalletFeature', () => ({ WalletFeature: () => null }));

const refuse = (status: number, code: string, message = 'Server words.') => () => { throw { response: { status, data: { success: false, error: { code, message } } } }; };
const video = (id: string, over: object = {}) => ({ id, title: `Video ${id}`, thumbnail_url: '', platform: 'other', storage_tier: 'external', duration: 1000, has_access: true, ...over });
const pass = (over: object = {}) => ({ id: 'p1', slug: 'gold', title: 'Gold', videos: [video('a'), video('b'), video('c')], channel: { name: 'Ana' }, has_access: true, ...over }) as unknown as Pass;
const seen = (id: string, over: object = {}) => ({ id, title: `Video ${id}`, description: null, thumbnailUrl: null, duration: 1000, position: 1, isNew: false, progress: null, ...over });
const space = (over: object = {}): PassSpace => ({
  role: 'buyer', member: { number: 12, joinedAt: '2026-12-01T00:00:00Z' }, note: null,
  videos: [seen('a', { progress: { positionSeconds: 0, finished: true } }), seen('b', { progress: { positionSeconds: 760, finished: false } }), seen('c', { isNew: true })],
  progress: { finished: 1, total: 3 }, resumeVideoId: 'b', files: [], discussion: { total: 0 }, emails: { on: true }, ...over,
}) as PassSpace;
const message = (id: number, body: string, over: Partial<DiscussionMessage> = {}): DiscussionMessage => ({
  id, threadId: null, video: { id: 'b', title: 'Video b' }, body, deleted: false, createdAt: '2026-12-30T10:00:00Z', editedAt: null, canEdit: false, canDelete: false,
  author: { name: 'Leo', pictureUrl: null, number: 4, isCreator: false, isYou: false }, ...over,
});
const thread = (first: DiscussionMessage, answers: DiscussionMessage[] = [], answerCount = answers.length): DiscussionThread => ({ ...first, answers, answerCount });
const fromCreator = { author: { name: 'Ana', pictureUrl: null, number: null, isCreator: true, isYou: false } };

const SPACE = 'GET /api/v1/pass-space/p1';
const THREADS = 'GET /api/v1/pass-space/p1/discussion';
const called = (route: string) => mockNetwork.calls.filter((call) => call.route === route);
let address = '';
const Address = () => { const { pathname, search } = useLocation(); address = pathname + search; return null; };
const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const show = (at = '/watch/p1') => act(async () => { render(
  <QueryClientProvider client={client()}><MemoryRouter initialEntries={[at]}><Address /><Routes><Route path="/watch/:passId" element={<PassWatchPage />} /><Route path="*" element={null} /></Routes></MemoryRouter></QueryClientProvider>,
); });
const player = async () => { await waitFor(() => expect(document.querySelector('video')).toBeInTheDocument()); return document.querySelector('video')!; };
/** jsdom plays nothing: the element says where it is. */
const start = (element: HTMLVideoElement) => {
  let position = 0;
  Object.defineProperty(element, 'currentTime', { configurable: true, get: () => position, set: (to: number) => { position = to; } });
  Object.defineProperty(element, 'duration', { configurable: true, get: () => 1000 });
  fireEvent.loadedMetadata(element);
  fireEvent.playing(element);
};
const at = (element: HTMLVideoElement, position: number) => { element.currentTime = position; fireEvent.timeUpdate(element); };

beforeAll(() => { HTMLMediaElement.prototype.play = () => Promise.resolve(); HTMLMediaElement.prototype.pause = () => undefined; });
beforeEach(() => {
  mockSignedIn = true;
  mockNetwork.calls = [];
  mockNetwork.routes = {
    'GET /api/v1/passes/p1': () => pass(),
    [SPACE]: () => space(),
    [THREADS]: () => ({ threads: [], nextCursor: null, total: 0 }),
    'GET /api/v1/profile': () => ({ username: 'me' }),
  };
  for (const id of ['a', 'b', 'c']) {
    mockNetwork.routes[`POST /api/v1/passes/videos/${id}/play-token`] = () => ({ video_id: id, playback_url: `https://files.test/${id}.mp4`, embed_url: null, expires_at: new Date(Date.now() + 3_600_000).toISOString() });
    mockNetwork.routes[`POST /api/v1/pass-videos/${id}/watch/start`] = () => ({ sessionId: 's', viewerRole: 'buyer', heartbeatIntervalSeconds: 15, sessionExpiresInSeconds: 21600 });
    mockNetwork.routes[`POST /api/v1/pass-videos/${id}/watch/progress`] = () => ({ completed: false });
  }
});

describe('coming back', () => {
  it('opens where the person was, a little before, and starts over when asked', async () => {
    await show();
    const element = await player();
    expect(element).toHaveAttribute('src', 'https://files.test/b.mp4');
    start(element);
    expect(element.currentTime).toBe(755);
    // The server must not hear 0: it would forget the place.
    expect(called('POST /api/v1/pass-videos/b/watch/start')[0].body).toMatchObject({ positionSeconds: 755 });
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(element.currentTime).toBe(0);
    expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
  });

  it.each([['before it plays', false], ['once it plays', true]])('goes to that place when it is known late, %s', async (_when, playing) => {
    let answer = (_space: PassSpace) => {};
    mockNetwork.routes[SPACE] = () => new Promise((resolve) => { answer = resolve; });
    await show('/watch/p1?video=b');
    // The page opens without the place after four seconds.
    await waitFor(() => expect(document.querySelector('video')).toBeInTheDocument(), { timeout: 6000 });
    const element = await player();
    if (playing) start(element);
    await act(async () => answer(space()));
    await screen.findByText('Member No. 12');
    if (!playing) start(element);
    expect(await screen.findByRole('button', { name: 'Start over' })).toBeInTheDocument();
    expect(element.currentTime).toBe(755);
  }, 10_000);

  it('opens on the video the address names, from the beginning when it is finished', async () => {
    await show('/watch/p1?video=a');
    const element = await player();
    expect(element).toHaveAttribute('src', 'https://files.test/a.mp4');
    start(element);
    expect(element.currentTime).toBe(0);
    expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
  });

  it('says who the person is here and how far they are', async () => {
    await show();
    expect(await screen.findByText('Member No. 12')).toBeInTheDocument();
    expect(screen.getByText('1 of 3 finished')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '76% watched' })).toBeInTheDocument();
    expect(screen.getByText('Finished')).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('moves the bar while watching, and counts the video once it ends, in place', async () => {
    await show();
    const element = await player();
    start(element);
    at(element, 900);
    expect(await screen.findByRole('progressbar', { name: '90% watched' })).toBeInTheDocument();
    mockNetwork.routes[SPACE] = () => space({ videos: [seen('a', { progress: { positionSeconds: 0, finished: true } }), seen('b', { progress: { positionSeconds: 0, finished: true } }), seen('c')], progress: { finished: 2, total: 3 }, resumeVideoId: 'c' });
    fireEvent.ended(element);
    expect(await screen.findByText('2 of 3 finished', {}, { timeout: 3000 })).toBeInTheDocument();
    // The video in front of the person stays.
    expect(document.querySelector('video')).toHaveAttribute('src', 'https://files.test/b.mp4');
  });

  it('plays without the space, and says what is missing', async () => {
    mockNetwork.routes[SPACE] = refuse(500, 'PASS_SPACE_FAILED');
    await show();
    expect(await player()).toHaveAttribute('src', 'https://files.test/a.mp4');
    expect(screen.getByText('Couldn’t load the files and the discussion.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Discussion/ })).not.toBeInTheDocument();
    mockNetwork.routes[SPACE] = () => space({ member: null });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: 'Discussion' })).toBeInTheDocument();
    expect(screen.queryByText(/Member No/)).not.toBeInTheDocument();
  });
});

describe('the note and the files', () => {
  const file = (id: string, over: object = {}) => ({ id, kind: 'file', name: `${id}.zip`, description: null, sizeBytes: 12_000_000, extension: 'zip', videoId: null, isNew: false, ...over });

  it('makes the links of the note pressable, and vouches for none', async () => {
    mockNetwork.routes[SPACE] = () => space({ note: { body: 'Live on https://meet.test/x. Not http://plain.test', updatedAt: new Date(Date.now() - 3 * 86_400_000).toISOString() } });
    await show();
    const link = await screen.findByRole('link', { name: 'https://meet.test/x' });
    expect(link).toHaveAttribute('rel', 'noopener nofollow ugc');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('link', { name: /plain/ })).not.toBeInTheDocument();
    expect(screen.getByText('Updated 3 days ago')).toBeInTheDocument();
  });

  it('downloads from a new address at each press, the files of this video first', async () => {
    mockNetwork.routes[SPACE] = () => space({ files: [file('other'), file('mine', { videoId: 'b', isNew: true })] });
    let turn = 0;
    mockNetwork.routes['POST /api/v1/pass-space/p1/files/mine/open'] = () => ({ kind: 'file', name: 'mine.zip', url: `https://files.test/signed-${(turn += 1)}`, expiresAt: '' });
    const pressed: string[] = [];
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function press(this: HTMLAnchorElement) { pressed.push(this.href); });
    await show();
    const first = await screen.findByRole('button', { name: 'Download mine.zip, New, ZIP, 12 MB' });
    expect(screen.getAllByRole('button', { name: /^Download/ })[0]).toBe(first);
    await act(async () => { fireEvent.click(first); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Download mine.zip, ZIP, 12 MB' })); });
    expect(pressed).toEqual(['https://files.test/signed-1', 'https://files.test/signed-2']);
    click.mockRestore();
  });

  it('opens the tab of a link at the press, before the address is known', async () => {
    mockNetwork.routes[SPACE] = () => space({ files: [file('board', { kind: 'link', name: 'Board', extension: null, sizeBytes: null })] });
    mockNetwork.routes['POST /api/v1/pass-space/p1/files/board/open'] = () => ({ kind: 'link', name: 'Board', url: 'https://board.test/', expiresAt: null });
    const tab = { document: document.implementation.createHTMLDocument(), opener: window, closed: false, close: () => undefined };
    const went: string[] = [];
    tab.document.addEventListener('click', (event) => { went.push((event.target as HTMLAnchorElement).href); });
    const open = jest.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    await show();
    const line = await screen.findByRole('button', { name: 'Open Board in a new tab' });
    fireEvent.click(line);
    expect(open).toHaveBeenCalledTimes(1);
    expect(tab.opener).toBeNull();
    await waitFor(() => expect(went).toEqual(['https://board.test/']));
    open.mockRestore();
  });
});

it('stops the emails about this pass, and says when it could not', async () => {
  mockNetwork.routes['PUT /api/v1/pass-space/p1/emails'] = ({ on }) => ({ on });
  await show();
  const emails = await screen.findByRole('switch', { name: 'Emails about this pass' });
  await act(async () => { fireEvent.click(emails); });
  expect(called('PUT /api/v1/pass-space/p1/emails')[0].body).toEqual({ on: false });
  expect(emails).not.toBeChecked();
  mockNetwork.routes['PUT /api/v1/pass-space/p1/emails'] = refuse(500, 'PASS_SPACE_FAILED');
  await act(async () => { fireEvent.click(emails); });
  await waitFor(() => expect(emails).not.toBeChecked());
});

describe('the discussion', () => {
  const panel = async () => { fireEvent.click(await screen.findByRole('button', { name: /^Discussion/ })); return screen.findByRole('complementary', { name: 'Discussion' }); };

  it('shows who writes, the creator’s answer first, and opens the video of a message', async () => {
    mockNetwork.routes[THREADS] = () => ({ threads: [thread(message(1, 'Which lens?', { video: { id: 'c', title: 'Video c' } }), [message(2, 'A 35 mm.', { threadId: 1, ...fromCreator }), message(3, 'Thanks', { threadId: 1 })])], nextCursor: null, total: 3 });
    await show();
    const side = within(await panel());
    expect(await side.findByText('Which lens?')).toBeInTheDocument();
    expect(side.getByText('No. 4')).toBeInTheDocument();
    expect(side.getByText('A 35 mm.')).toBeInTheDocument();
    expect(side.getByText('Creator')).toBeInTheDocument();
    expect(side.queryByText('Thanks')).not.toBeInTheDocument();
    fireEvent.click(side.getByRole('button', { name: 'Show 1 reply' }));
    expect(side.getByText('Thanks')).toBeInTheDocument();
    fireEvent.click(side.getAllByRole('button', { name: 'Watch “Video c”' })[0]);
    await waitFor(() => expect(address).toContain('video=c'));
    expect(address).toContain('panel=discussion');
  });

  it('posts under the video on the stage, answers, and keeps what was refused', async () => {
    let list: DiscussionThread[] = [];
    mockNetwork.routes[THREADS] = () => ({ threads: list, nextCursor: null, total: list.length });
    mockNetwork.routes['POST /api/v1/pass-space/p1/discussion'] = ({ body }) => { const made = message(7, body); list = [thread(made)]; return { message: made, total: 1 }; };
    await show();
    const side = within(await panel());
    const write = async (field: string, text: string, button: string) => {
      fireEvent.change(side.getByRole('textbox', { name: field }), { target: { value: text } });
      await act(async () => { fireEvent.click(side.getByRole('button', { name: button })); });
    };
    await write('Write a message', 'Hello', 'Post message');
    expect(await side.findByText('Hello')).toBeInTheDocument();
    fireEvent.click(side.getByRole('button', { name: 'Reply to Leo' }));
    mockNetwork.routes['POST /api/v1/pass-space/p1/discussion'] = ({ body, answerTo }) => { list = [thread(message(answerTo, 'Hello'), [message(8, body, { threadId: answerTo })])]; return { message: message(8, body), total: 2 }; };
    await write('Reply to Leo', 'Hi', 'Reply');
    expect(await side.findByText('Hi')).toBeInTheDocument();
    expect(called('POST /api/v1/pass-space/p1/discussion').map(({ body }) => body)).toEqual([{ body: 'Hello', videoId: 'b' }, { body: 'Hi', answerTo: 7, videoId: 'b' }]);

    mockNetwork.routes['POST /api/v1/pass-space/p1/discussion'] = refuse(429, 'RATE_LIMITED', 'You are writing fast. Wait a minute and try again.');
    await write('Write a message', 'Again', 'Post message');
    expect(side.getByRole('alert')).toHaveTextContent('Wait a minute');
    expect(side.getByRole('textbox', { name: 'Write a message' })).toHaveValue('Again');
    mockNetwork.routes['POST /api/v1/pass-space/p1/discussion'] = refuse(403, 'ACCOUNT_MUTED');
    await write('Write a message', 'Again', 'Post message');
    expect(side.getByRole('alert')).toHaveTextContent('You can’t post messages right now.');
  });

  it('deletes a message that has answers down to one line', async () => {
    const mine = { canEdit: true, canDelete: true, author: { name: 'Me', pictureUrl: null, number: 12, isCreator: false, isYou: true } };
    const answer = message(2, 'Yes', { threadId: 1, ...fromCreator });
    let gone = false;
    mockNetwork.routes[THREADS] = () => ({ threads: [thread(gone ? message(1, '', { body: null, author: null, deleted: true }) : message(1, 'A question', mine), [answer])], nextCursor: null, total: gone ? 1 : 2 });
    mockNetwork.routes['DELETE /api/v1/pass-space/p1/discussion/1'] = () => { gone = true; return { message: null, total: 1 }; };
    await show();
    const side = within(await panel());
    fireEvent.keyDown(await side.findByRole('button', { name: 'More for the message by Me' }), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Delete message' })); });
    expect(await side.findByText('Message deleted')).toBeInTheDocument();
    expect(side.queryByText('A question')).not.toBeInTheDocument();
    expect(side.getByText('Yes')).toBeInTheDocument();
  });

  it('reads the rest of a long thread when it is unfolded, and the next page on demand', async () => {
    mockNetwork.routes[THREADS] = (_body, params) => (params?.cursor ? { threads: [thread(message(1, 'Oldest'))], nextCursor: null, total: 4 } : { threads: [thread(message(5, 'Long one'), [message(6, 'First', { threadId: 5 })], 2)], nextCursor: 'next', total: 4 });
    mockNetwork.routes['GET /api/v1/pass-space/p1/discussion/5'] = () => ({ thread: thread(message(5, 'Long one'), [message(6, 'First', { threadId: 5 }), message(7, 'Second', { threadId: 5 })]) });
    await show();
    const side = within(await panel());
    fireEvent.click(await side.findByRole('button', { name: 'Show 2 replies' }));
    expect(await side.findByText('Second')).toBeInTheDocument();
    fireEvent.click(side.getByRole('button', { name: 'Show more' }));
    expect(await side.findByText('Oldest')).toBeInTheDocument();
  });

  it('opens the thread an email leads to, then the others', async () => {
    mockNetwork.routes['GET /api/v1/pass-space/p1/discussion/2'] = () => ({ thread: thread(message(1, 'Old question'), [message(2, 'The answer', { threadId: 1, ...fromCreator })]) });
    mockNetwork.routes[THREADS] = () => ({ threads: [thread(message(9, 'Newest'))], nextCursor: null, total: 3 });
    await show('/watch/p1?message=2');
    expect(await screen.findByText('The answer')).toBeInTheDocument();
    expect(screen.queryByText('Newest')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All messages' }));
    expect(await screen.findByText('Newest')).toBeInTheDocument();
    expect(address).toBe('/watch/p1?panel=discussion');
  });

  it.each(['/watch/p1?message=2', '/watch/p1?from=email'])('asks a signed-out reader of an email to sign in, and comes back: %s', async (link) => {
    mockSignedIn = false;
    mockNetwork.routes['GET /api/v1/passes/p1'] = () => pass({ has_access: false });
    await show(link);
    await waitFor(() => expect(address).toBe(`/sign-in?redirect_url=${encodeURIComponent(link)}`));
    expect(called(SPACE)).toHaveLength(0);
  });

  it('closes to a person who no longer has the pass, and leaves for its sale page', async () => {
    mockNetwork.routes[THREADS] = () => ({ threads: [thread(message(1, 'Private words'))], nextCursor: null, total: 1 });
    await show();
    const side = within(await panel());
    expect(await side.findByText('Private words')).toBeInTheDocument();
    mockNetwork.routes['POST /api/v1/pass-space/p1/discussion'] = refuse(403, 'PASS_REQUIRED');
    mockNetwork.routes['GET /api/v1/passes/p1'] = () => pass({ has_access: false });
    fireEvent.change(side.getByRole('textbox', { name: 'Write a message' }), { target: { value: 'Hello' } });
    await act(async () => { fireEvent.click(side.getByRole('button', { name: 'Post message' })); });
    await waitFor(() => expect(address).toBe('/p/gold'));
    expect(screen.queryByText('Private words')).not.toBeInTheDocument();
  });
});

describe('before buying, and in the profile', () => {
  const sale = (over: object) => render(<QueryClientProvider client={client()}><MemoryRouter><SaleDetails pass={pass({ has_access: false, ...over })} owned={false} /></MemoryRouter></QueryClientProvider>);

  it('shows what is included, locked, and what each video is about', () => {
    sale({ videos: [video('a', { description: 'How to light a face.' }), video('b')], included_files: [{ kind: 'file', name: 'Color presets', description: null, extension: 'zip', size_bytes: 12_000_000 }, { kind: 'link', name: 'Board', description: null, extension: null, size_bytes: null }, { kind: 'file', name: 'Camera guide', description: 'Every setting', extension: 'pdf', size_bytes: 2_000_000 }] });
    const list = screen.getByRole('heading', { name: 'Included' }).closest('section')!;
    expect(within(list).getAllByRole('listitem').map((line) => line.textContent)).toEqual(['Color presetsZIP12 MB', 'Board', 'Camera guideEvery settingPDF2 MB']);
    expect(within(list).getAllByRole('img', { name: 'Opens with the pass' })).toHaveLength(3);
    expect(within(list).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('How to light a face.')).toBeInTheDocument();
  });

  it('says nothing of files when there are none', () => {
    sale({ included_files: [] });
    expect(screen.queryByText('Included')).not.toBeInTheDocument();
  });

  it('puts the number and the progress on the tile', () => {
    const { rerender } = render(<MemoryRouter><PassCard pass={pass({ member_number: 12, progress: { finished: 3, total: 8 } })} /></MemoryRouter>);
    expect(screen.getByText('Member No. 12')).toBeInTheDocument();
    expect(screen.getByText('3 of 8 finished')).toBeInTheDocument();
    rerender(<MemoryRouter><PassCard pass={pass({ progress: { finished: 0, total: 8 } })} /></MemoryRouter>);
    expect(screen.queryByText(/finished|Member/)).not.toBeInTheDocument();
  });
});
