import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getCreatorPassVideos } from '../../../../api/creatorBusiness';
import { passSpaceApi } from '../../../../api/passSpace';
import * as api from '../../../../api/passSpaceCreator';
import type { Pass } from '../../../../types/pass';
import type { CreatorFile, CreatorFiles } from '../../../../types/passSpace';
import { toast, TooltipProvider } from '../../../ui';
import { PassFiles } from '../files/PassFiles';
import { PassDiscussion } from '../PassDiscussion';
import { PassNote } from '../PassNote';
import { PassUpdateLine } from '../PassUpdateLine';
import { PassVideos } from '../videos/PassVideos';

jest.mock('../../../../api/passSpaceCreator');
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getCreatorPassVideos: jest.fn() }));
jest.mock('../../../../api/passSpace', () => {
  const actual = jest.requireActual('../../../../api/passSpace');
  return { ...actual, passSpaceApi: { ...actual.passSpaceApi, post: jest.fn(), remove: jest.fn() } };
});
jest.mock('../../../../hooks/useSignedInAction', () => ({ useSignedInAction: () => (action: () => void) => action() }));

const server = api as jest.Mocked<typeof api>;
const refused = (status: number, code: string) => ({ response: { status, data: { error: { code, message: code } } } });
let client: QueryClient;
const show = (page: React.ReactElement) => render(
  <QueryClientProvider client={client}><TooltipProvider><MemoryRouter>{page}</MemoryRouter></TooltipProvider></QueryClientProvider>,
);
const choose = async (name: string, action: string) => {
  fireEvent.keyDown(await screen.findByRole('button', { name: `Actions for ${name}` }), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
};

beforeEach(() => { jest.resetAllMocks(); client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } }); });
afterEach(() => client.clear());

describe('the videos', () => {
  const PASS = { id: 'gold', title: 'Gold pass', publish_status: 'published', videos: [] } as unknown as Pass;
  const video = (videoId: string, title: string, description: string | null = null) => ({
    videoId, title, description, position: 1, thumbnailUrl: null, durationSeconds: 90, platform: 'youtube', problem: null, problemReason: null, lastCheckedAt: null,
    canCheck: false, canRemove: false, removeBlockedReason: null, canReplace: false, addedAt: '2026-01-01',
  });
  const list = (...videos: object[]) => ({ videos, buyersWithAccess: 3, reorderable: true }) as never;
  const [one, two, three] = [video('v1', 'One'), video('v2', 'Two', 'About two'), video('v3', 'Three')];
  const titles = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getByText(/^(One|Two|Three)$/).textContent);

  it('sends the whole order once, after the last move', async () => {
    (getCreatorPassVideos as jest.Mock).mockResolvedValue(list(one, two, three));
    server.orderPassVideos.mockResolvedValue(list(two, three, one));
    show(<PassVideos pass={PASS} />);
    await choose('One', 'Move down');
    await choose('One', 'Move down');
    expect(titles()).toEqual(['Two', 'Three', 'One']);
    expect(screen.getByRole('status')).toHaveTextContent('One: 3 of 3');
    await waitFor(() => expect(server.orderPassVideos).toHaveBeenCalledWith('gold', ['v2', 'v3', 'v1']), { timeout: 2000 });
    expect(server.orderPassVideos).toHaveBeenCalledTimes(1);
    expect(titles()).toEqual(['Two', 'Three', 'One']);
  });

  it('shows the current list and says so when it changed meanwhile', async () => {
    const said = jest.spyOn(toast, 'error');
    (getCreatorPassVideos as jest.Mock).mockResolvedValueOnce(list(one, two)).mockResolvedValue(list(three, one, two));
    server.orderPassVideos.mockRejectedValue(refused(409, 'ORDER_STALE'));
    show(<PassVideos pass={PASS} />);
    await choose('Two', 'Move up');
    await waitFor(() => expect(said).toHaveBeenCalledWith('The list changed in the meantime. This is the current order: move it again.'), { timeout: 2000 });
    await waitFor(() => expect(titles()).toEqual(['Three', 'One', 'Two']));
  });

  it('writes a description where it is read, and removes it when emptied', async () => {
    (getCreatorPassVideos as jest.Mock).mockResolvedValue(list(one, two));
    server.describePassVideo.mockResolvedValueOnce(list(video('v1', 'One', 'About one'), two)).mockResolvedValue(list(one, two));
    show(<PassVideos pass={PASS} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add description: One' }));
    const field = screen.getByRole('textbox', { name: 'Description of One' });
    expect(field).toHaveAttribute('maxlength', '1000');
    fireEvent.change(field, { target: { value: ' About one ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save description' }));
    // The field gives its place to the text, and the focus to its button.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit the description of One' })).toHaveFocus());
    expect(screen.getByText('About one')).toBeInTheDocument();
    expect(server.describePassVideo).toHaveBeenLastCalledWith('gold', 'v1', 'About one');
    fireEvent.click(screen.getByRole('button', { name: 'Edit the description of Two' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Description of Two' }), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save description' }));
    await waitFor(() => expect(server.describePassVideo).toHaveBeenLastCalledWith('gold', 'v2', null));
  });
});

describe('the files', () => {
  const file = (id: string, name: string, over: Partial<CreatorFile> = {}): CreatorFile => ({
    id, kind: 'file', name, fileName: `${id}_final.pdf`, description: null, sizeBytes: 2_000_000, extension: 'pdf', videoId: null, status: 'ready', url: null, downloads: 0, replacement: null, canRemove: true, addedAt: '2026-01-01', ...over,
  });
  const MB = 1024 ** 2;
  const files = (list: CreatorFile[], usage = { items: list.length, bytes: 0 }): CreatorFiles => ({ files: list, usage, limits: { items: 20, bytesPerFile: 500 * MB, bytesPerPass: 2048 * MB, extensions: ['pdf', 'zip'] } });
  const sized = (name: string, size: number) => Object.defineProperty(new File(['x'], name), 'size', { value: size });
  const pick = (...chosen: File[]) => fireEvent.change(screen.getByLabelText('Files to add', { selector: 'input' }), { target: { files: chosen } });

  it('refuses what cannot be in a pass before sending anything', async () => {
    server.getPassFiles.mockResolvedValue(files([], { items: 0, bytes: 1900 * MB }));
    server.addPassFile.mockReturnValue(new Promise(() => undefined));
    show(<PassFiles passId="gold" videos={[]} />);
    await screen.findByRole('heading', { name: 'No files yet' });
    pick(sized('Setup.exe', 5), sized('Lesson.mp4', 5), sized('Empty.pdf', 0), sized('Huge.zip', 501 * MB), sized('Second.zip', 200 * MB), sized('Fine.PDF', 5));
    expect(await screen.findByRole('alert')).toHaveTextContent([
      '“Setup.exe” wasn’t added. This kind of file can’t be in a pass.',
      '“Lesson.mp4” wasn’t added. A video goes in the videos of the pass.',
      '“Empty.pdf” wasn’t added. The file is empty.',
      '“Huge.zip” wasn’t added. A file can be up to 500 MB.',
      '“Second.zip” wasn’t added. The files of a pass can take 2 GB in all.',
    ].join(''));
    // The one that can go needs a title: the name of the file is not proposed.
    const dialog = screen.getByRole('dialog', { name: 'Add file' });
    expect(within(dialog).getByText('Fine.PDF, 5 B')).toBeInTheDocument();
    const title = within(dialog).getByRole('textbox', { name: 'Title' });
    expect(title).toHaveValue('');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add file' }));
    expect(await within(dialog).findByText('Give it a title.')).toBeInTheDocument();
    expect(server.addPassFile).not.toHaveBeenCalled();
    fireEvent.change(title, { target: { value: ' The workbook ' } });
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Description' }), { target: { value: 'One exercise a day' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add file' }));
    await waitFor(() => expect(server.addPassFile).toHaveBeenCalledWith('gold', { name: 'The workbook', description: 'One exercise a day', fileName: 'Fine.PDF', sizeBytes: 5 }));
    expect(server.addPassFile).toHaveBeenCalledTimes(1);
  });

  it('offers to replace a promised file, not to remove it, and explains a refusal that comes late', async () => {
    server.getPassFiles.mockResolvedValue(files([file('f1', 'Sold.pdf', { canRemove: false, downloads: 12 }), file('f2', 'New.pdf')]));
    server.removePassFile.mockRejectedValue(refused(409, 'FILE_PROMISED'));
    show(<PassFiles passId="gold" videos={[]} />);
    expect(await screen.findByText('Downloaded by 12 people')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Actions for Sold.pdf' }), { key: 'Enter' });
    expect(await screen.findByRole('menuitem', { name: 'Replace file' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Remove from pass' })).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    await choose('New.pdf', 'Remove from pass');
    fireEvent.click(await screen.findByRole('button', { name: 'Remove file' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('People bought this pass with this file, so it stays. You can replace it.');
  });

  it('adds a link, and changes the title and the description of a file', async () => {
    server.getPassFiles.mockResolvedValue(files([file('f1', 'Notes.pdf')], { items: 17, bytes: 0 }));
    server.addPassLink.mockResolvedValue({ file: file('l1', 'Group') });
    server.editPassFile.mockResolvedValue({ file: file('f1', 'Workbook.pdf') });
    show(<PassFiles passId="gold" videos={[{ id: 'v1', title: 'One' }]} />);
    expect(await screen.findByText('17 of 20 files and links')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add link' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add link' });
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Link' }), { target: { value: 'http://example.com' } });
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Group' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add link' }));
    expect(await within(dialog).findByText('Paste a full link that starts with https://')).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Link' }), { target: { value: 'https://example.com/group' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add link' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(server.addPassLink).toHaveBeenCalledWith('gold', { name: 'Group', description: null, url: 'https://example.com/group', videoId: null });
    fireEvent.click(screen.getByRole('button', { name: 'Edit Notes.pdf' }));
    const edit = await screen.findByRole('dialog', { name: 'Edit file' });
    // Which file it is stays readable, and is not a field.
    expect(within(edit).getByText('f1_final.pdf, 2 MB')).toBeInTheDocument();
    fireEvent.change(within(edit).getByRole('textbox', { name: 'Title' }), { target: { value: 'Workbook' } });
    fireEvent.change(within(edit).getByRole('textbox', { name: 'Description' }), { target: { value: 'One exercise a day' } });
    fireEvent.click(within(edit).getByRole('button', { name: 'Save file' }));
    await waitFor(() => expect(server.editPassFile).toHaveBeenCalledWith('gold', 'f1', { name: 'Workbook', description: 'One exercise a day' }));
  });
});

describe('the note', () => {
  it('goes away when it is emptied', async () => {
    server.getPassNote.mockResolvedValue({ note: { body: 'Welcome in', updatedAt: '2026-01-01' } });
    server.savePassNote.mockResolvedValue({ note: null });
    show(<PassNote passId="gold" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit note' }));
    const field = screen.getByRole('textbox', { name: 'Note to holders' });
    expect(field).toHaveAttribute('maxlength', '500');
    fireEvent.change(field, { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    const write = await screen.findByRole('button', { name: 'Write a note' });
    expect(server.savePassNote).toHaveBeenCalledWith('gold', '');
    expect(screen.queryByText('Welcome in')).not.toBeInTheDocument();
    expect(write).toHaveFocus();
  });
});

describe('the email to the holders', () => {
  const update = (minutes: number) => ({ update: { id: 7, sendAfter: new Date(Date.now() + minutes * 60_000).toISOString(), items: [], recipients: 12 } });

  it('is stopped with one press', async () => {
    server.getPassUpdate.mockResolvedValue(update(23.5));
    server.cancelPassUpdate.mockResolvedValue({ update: null });
    show(<PassUpdateLine passId="gold" />);
    expect(await screen.findByText('12 holders get one email in 24 minutes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Don’t send' }));
    await waitFor(() => expect(screen.queryByText(/one email/)).not.toBeInTheDocument());
    expect(server.cancelPassUpdate).toHaveBeenCalledWith('gold', 7);
  });

  it('says when it is too late, and goes away', async () => {
    const said = jest.spyOn(toast, 'error');
    server.getPassUpdate.mockResolvedValueOnce(update(20 * 60)).mockResolvedValue({ update: null });
    server.cancelPassUpdate.mockRejectedValue(refused(409, 'UPDATE_NOT_PENDING'));
    show(<PassUpdateLine passId="gold" />);
    expect(await screen.findByText('12 holders get one email in 20 hours')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Don’t send' }));
    await waitFor(() => expect(said).toHaveBeenCalledWith('This email has already left, or was already stopped.'));
    await waitFor(() => expect(screen.queryByText(/one email/)).not.toBeInTheDocument());
  });
});

describe('the discussion', () => {
  const thread = (id: number, name: string, body: string) => ({
    id, threadId: null, video: null, author: { name, pictureUrl: null, number: id, isCreator: false, isYou: false }, body, deleted: false,
    createdAt: '2026-01-01T00:00:00Z', editedAt: null, canEdit: false, canDelete: true, answers: [], answerCount: 0,
  });
  const page = (threads: object[], over: object = {}) => ({ threads, nextCursor: null, total: 2, filter: 'all', unanswered: 1, settings: { emailsOn: true }, ...over }) as never;

  it('shows the messages without an answer, answers one, and turns the emails off', async () => {
    const [ana, ben] = [thread(1, 'Ana', 'When is the next one?'), thread(2, 'Ben', 'Thank you')];
    let answered = false;
    server.getCreatorDiscussion.mockImplementation(async (_pass, filter) => (filter === 'all' ? page([ana, ben], { unanswered: answered ? 0 : 1 }) : page(answered ? [] : [ana], { unanswered: answered ? 0 : 1 })));
    (passSpaceApi.post as jest.Mock).mockImplementation(async () => { answered = true; return {}; });
    server.saveDiscussionSettings.mockResolvedValue({ emailsOn: false });
    show(<PassDiscussion passId="gold" manyVideos={false} />);
    expect(await screen.findByText('Thank you')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Not answered ?1/ }));
    await waitFor(() => expect(screen.queryByText('Thank you')).not.toBeInTheDocument());
    fireEvent.click(await screen.findByRole('button', { name: 'Reply to Ana' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reply to Ana' }), { target: { value: 'Friday' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    await waitFor(() => expect(passSpaceApi.post).toHaveBeenCalledWith('gold', { body: 'Friday', answerTo: 1 }));
    expect(await screen.findByRole('heading', { name: 'You answered everyone' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Email me about new messages' }));
    await waitFor(() => expect(server.saveDiscussionSettings).toHaveBeenCalledWith('gold', { emailsOn: false }));
  });

  it('goes on to the next page and deletes a message', async () => {
    server.getCreatorDiscussion.mockImplementation(async (_pass, _filter, cursor) => (cursor ? page([thread(2, 'Ben', 'Older')]) : page([thread(1, 'Ana', 'Newer')], { nextCursor: 'c1' })));
    (passSpaceApi.remove as jest.Mock).mockResolvedValue({ message: null, total: 1 });
    show(<PassDiscussion passId="gold" manyVideos={false} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Show more' }));
    expect(await screen.findByText('Older')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('button', { name: 'More for the message by Ben' }), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete message' }));
    await waitFor(() => expect(passSpaceApi.remove).toHaveBeenCalledWith('gold', 2));
  });
});
