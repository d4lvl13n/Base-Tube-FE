import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ctrApi } from '../../../../api/ctr';
import { thumbnailApi } from '../../../../api/thumbnail';
import { CreateThumbnail } from '../CreateThumbnail';
import { Step } from '../Step';
import { thumbnailError } from '../thumbnailError';

const mockVideo = jest.fn();
const mockPrompt = jest.fn();
const mockPhoto = jest.fn();
const mockRefine = jest.fn();
jest.mock('../../../../hooks/useAIthumbnail', () => ({ useAIthumbnail: () => ({ generateForVideo: mockVideo, generateFromPrompt: mockPrompt, generateWithReference: mockPhoto, refineThumbnail: mockRefine, isRefiningThumbnail: false }) }));
jest.mock('../../../../api/ctr', () => ({ ctrApi: { getQuota: jest.fn(), auditThumbnail: jest.fn(), applyFinalAdjustments: jest.fn() } }));

jest.mock('../../../../api/thumbnail', () => ({ thumbnailApi: { getThumbnailJob: jest.fn() } }));

const readJob = thumbnailApi.getThumbnailJob as jest.Mock;
const url = (name: string) => `https://example.com/${name}.png`;
const answer = (...names: string[]) => ({ data: { thumbnails: names.map((name) => ({ thumbnailUrl: url(name), conceptName: name })) } });
const onUse = jest.fn();
const onBack = jest.fn();
const show = (props: Partial<React.ComponentProps<typeof CreateThumbnail>> = {}) =>
  render(<CreateThumbnail videoId={12} title="My camera" description="<p>Review</p>" onUse={onUse} onBack={onBack} {...props} />);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  mockVideo.mockResolvedValue(answer('Spotlight', 'Contrast', 'Wide'));
  mockPrompt.mockResolvedValue(answer('Idea'));
  mockPhoto.mockResolvedValue({ success: true, jobId: 'job-1' });
  URL.createObjectURL = jest.fn(() => 'blob:photo');
  URL.revokeObjectURL = jest.fn();
});

it('requests nothing until the button, then uses only the chosen thumbnail', async () => {
  show();
  expect(mockVideo).not.toHaveBeenCalled();
  expect(ctrApi.getQuota).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('What will viewers discover?'), { target: { value: 'Better in my test' } });
  press('Create 3 thumbnails');
  const choices = await screen.findByRole('radiogroup', { name: 'Choose a thumbnail' });
  expect(mockVideo).toHaveBeenCalledTimes(1);
  expect(mockVideo).toHaveBeenCalledWith(12, expect.objectContaining({ n: 3, size: 'landscape', distinctConcepts: true, creatorBrief: { title: 'My camera', description: 'Review', creatorHook: 'Better in my test' } }));
  expect(ctrApi.getQuota).not.toHaveBeenCalled();
  expect(onUse).not.toHaveBeenCalled();
  expect(within(choices).getByRole('radio', { name: 'Spotlight' })).toBeChecked();
  fireEvent.click(within(choices).getByRole('radio', { name: 'Wide' }));
  press('Use this thumbnail');
  expect(onUse).toHaveBeenCalledWith(url('Wide'));
  expect(onBack).toHaveBeenCalledTimes(1);
});

describe('with a photo, made by a job on the server', () => {
  const photo = new File(['image'], 'camera.png', { type: 'image/png' });
  const start = async () => {
    fireEvent.change(screen.getByLabelText('Subject photo'), { target: { files: [photo] } });
    press('Create 3 thumbnails');
    await act(async () => {});
  };
  const wait = (ms = 2_500) => act(async () => { jest.advanceTimersByTime(ms); });
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it('follows the job and shows every image it made', async () => {
    readJob.mockResolvedValueOnce({ jobId: 'job-1', status: 'pending' }).mockResolvedValueOnce({ jobId: 'job-1', status: 'processing' })
      .mockResolvedValueOnce({ jobId: 'job-1', status: 'completed', result: answer('Near', 'Far').data });
    show();
    await start();
    expect(mockPhoto).toHaveBeenCalledWith(expect.objectContaining({ referenceImage: photo, referenceRole: 'subject', n: 3, async: true }));
    expect(mockVideo).not.toHaveBeenCalled();
    await wait();
    await wait();
    expect(screen.queryByRole('radiogroup', { name: 'Choose a thumbnail' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await wait();
    expect(screen.getByRole('radio', { name: 'Near' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Far' })).toBeInTheDocument();
    await wait(30_000);
    expect(readJob).toHaveBeenCalledTimes(3);
    expect(readJob).toHaveBeenCalledWith('job-1', expect.any(AbortSignal));
  });

  it('shows the image of a job that made only one', async () => {
    readJob.mockResolvedValue({ jobId: 'job-1', status: 'completed', result: { thumbnailUrl: url('one') } });
    show();
    await start();
    await wait();
    press('Use this thumbnail');
    expect(onUse).toHaveBeenCalledWith(url('one'));
  });

  it('says when the job failed or is gone, and never asks for another one itself', async () => {
    readJob.mockResolvedValueOnce({ jobId: 'job-1', status: 'failed', error: 'TypeError: x of undefined' });
    show();
    await start();
    await wait();
    expect(screen.getByRole('alert')).toHaveTextContent('The thumbnails couldn’t be created. Try again.');
    await wait(60_000);
    expect(mockPhoto).toHaveBeenCalledTimes(1);
    readJob.mockRejectedValueOnce({ response: { status: 404 } });
    press('Create 3 thumbnails');
    await act(async () => {});
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await wait();
    expect(screen.getByRole('alert')).toHaveTextContent('The thumbnails couldn’t be created. Try again.');
    expect(mockPhoto).toHaveBeenCalledTimes(2);
  });

  it('does not lose the job to one failed read', async () => {
    readJob.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce({ jobId: 'job-1', status: 'completed', result: answer('Near').data });
    show();
    await start();
    await wait();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await wait();
    expect(screen.getByRole('radio', { name: 'Near' })).toBeChecked();
  });

  it('stops reading when the creator leaves', async () => {
    readJob.mockResolvedValue({ jobId: 'job-1', status: 'processing' });
    const { unmount } = show();
    await start();
    await wait();
    unmount();
    await wait(30_000);
    expect(readJob).toHaveBeenCalledTimes(1);
  });

  it('stops waiting after ten minutes', async () => {
    readJob.mockResolvedValue({ jobId: 'job-1', status: 'processing' });
    show();
    await start();
    for (let read = 0; read < 241; read += 1) await wait();
    expect(screen.getByRole('alert')).toHaveTextContent('The thumbnails took too long to create');
    const reads = readJob.mock.calls.length;
    await wait(30_000);
    expect(readJob).toHaveBeenCalledTimes(reads);
  });
});

it('follows the creator’s own idea, also for a video that is not saved yet', async () => {
  show({ videoId: undefined });
  fireEvent.change(screen.getByLabelText('Your idea for the image'), { target: { value: 'A camera on the moon' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Short' }));
  press('Create 3 thumbnails');
  await screen.findByRole('radio', { name: 'Idea' });
  expect(mockPrompt).toHaveBeenCalledWith(expect.objectContaining({ prompt: 'A camera on the moon', size: 'short', creatorBrief: expect.objectContaining({ title: 'A camera on the moon' }) }));
});

it('keeps earlier thumbnails, and stops after three more rounds until something changes', async () => {
  show();
  press('Create 3 thumbnails');
  await screen.findByRole('radio', { name: 'Spotlight' });
  for (const round of ['Two', 'Three', 'Four']) {
    mockVideo.mockResolvedValue(answer(round));
    press('Create 3 more');
    expect(await screen.findByRole('radio', { name: round })).toBeChecked();
  }
  expect(screen.getByRole('radio', { name: 'Spotlight' })).toBeInTheDocument();
  press('Create 3 more');
  expect(await screen.findByRole('alert')).toHaveTextContent('Change something above to create more.');
  expect(mockVideo).toHaveBeenCalledTimes(4);
  fireEvent.change(screen.getByLabelText('What will viewers discover?'), { target: { value: 'New' } });
  mockVideo.mockResolvedValue(answer('Five'));
  press('Create 3 more');
  expect(await screen.findByRole('radio', { name: 'Five' })).toBeChecked();
});

it('changes the chosen thumbnail and uses the changed one', async () => {
  mockRefine.mockResolvedValue({ data: { thumbnailUrl: url('edited') } });
  show();
  press('Create 3 thumbnails');
  await screen.findByRole('radio', { name: 'Spotlight' });
  press('Change this thumbnail');
  fireEvent.change(screen.getByLabelText('Edit instruction'), { target: { value: 'Make it blue' } });
  press('Apply edit');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled());
  expect(mockRefine).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: url('Spotlight'), instruction: expect.stringContaining('Make it blue') }));
  press('Use this thumbnail');
  expect(onUse).toHaveBeenCalledWith(url('edited'));
});

it('says a failure and an empty answer, and never shows them as thumbnails', async () => {
  mockVideo.mockRejectedValueOnce({ response: { status: 429, data: { error: { code: 'QUOTA_EXCEEDED' } } } });
  show();
  press('Create 3 thumbnails');
  expect(await screen.findByRole('alert')).toHaveTextContent('You’ve reached today’s limit for thumbnails.');
  mockVideo.mockResolvedValueOnce({ success: true });
  press('Create 3 thumbnails');
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('The thumbnails couldn’t be created. Try again.'));
  expect(screen.queryByRole('radiogroup', { name: 'Choose a thumbnail' })).not.toBeInTheDocument();
});

it('is still there after going back', async () => {
  const panel = (open: boolean) => <Step open={open}><CreateThumbnail videoId={12} title="My camera" description="" onUse={onUse} onBack={onBack} /></Step>;
  const { rerender } = render(panel(true));
  expect(screen.getByRole('heading', { name: 'Create a thumbnail' })).toHaveFocus();
  press('Create 3 thumbnails');
  await screen.findByRole('radio', { name: 'Spotlight' });
  rerender(panel(false));
  expect(screen.queryByRole('radio', { name: 'Spotlight' })).not.toBeInTheDocument();
  rerender(panel(true));
  expect(screen.getByRole('radio', { name: 'Spotlight' })).toBeChecked();
});

it('puts each server answer in words with a next step', () => {
  expect(thumbnailError(new Error('Network Error'))).toMatch(/Check your connection/);
  expect(thumbnailError({ response: { status: 402 } })).toBe('You don’t have enough credits for this.');
  expect(thumbnailError({ response: { status: 429, data: { error: { code: 'QUOTA_EXCEEDED', resetsAt: '2026-01-01T00:00:00Z' } } } })).toMatch(/You can create more after \d/);
  expect(thumbnailError({ response: { status: 429 } })).toMatch(/Try again in a minute/);
  expect(thumbnailError({ response: { status: 400, data: { error: { message: 'Invalid n value. Must be between 1 and 10' } } } })).toBe('No thumbnail can be made from this. Change the idea or the photo, then try again.');
});
