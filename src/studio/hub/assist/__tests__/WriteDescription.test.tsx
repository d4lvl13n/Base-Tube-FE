import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getChannelDescription } from '../../../../api/channel';
import { generateVideoDescription } from '../../../../api/video';
import { WriteDescription } from '../WriteDescription';

jest.mock('../../../../api/channel', () => ({ getChannelDescription: jest.fn() }));
jest.mock('../../../../api/video', () => ({ generateVideoDescription: jest.fn() }));

const TEXT = 'A hook.\n\n• First point\n\n#one';
const onUse = jest.fn();
const onBack = jest.fn();
const show = (props: Partial<React.ComponentProps<typeof WriteDescription>> = {}) =>
  render(<WriteDescription about="video" title="My clip" description="" onUse={onUse} onBack={onBack} {...props} />);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  (generateVideoDescription as jest.Mock).mockResolvedValue({ description: TEXT, suggestedTitle: 'A better title' });
  (getChannelDescription as jest.Mock).mockResolvedValue({ success: true, description: TEXT });
});

it('asks only on a click, with what is known about the video', async () => {
  show({ description: '<p>Draft</p>', context: { tags: 'a, b', channelName: 'Base Tube', channelDescription: '<p>About</p>' } });
  expect(generateVideoDescription).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Keywords'), { target: { value: 'camera' } });
  fireEvent.change(screen.getByLabelText('What should it say?'), { target: { value: 'A review' } });
  press('Write description');
  await screen.findByText(/First point/);
  expect(generateVideoDescription).toHaveBeenCalledWith(expect.objectContaining({ title: 'My clip', keywords: 'camera', additionalInfo: 'A review', existingDescription: 'Draft', tags: 'a, b', channelName: 'Base Tube', channelDescription: 'About' }));
});

it('changes nothing until the creator uses it, then hands over the lines as written', async () => {
  show();
  press('Write description');
  const suggestion = await screen.findByRole('region', { name: 'Suggested description' });
  expect(suggestion.querySelector('p')!.textContent).toBe(TEXT);
  expect(onUse).not.toHaveBeenCalled();
  press('Use this title');
  expect(onUse).toHaveBeenLastCalledWith({ title: 'A better title' });
  expect(screen.getByText('Title changed')).toBeInTheDocument();
  press('Use this description');
  expect(onUse).toHaveBeenLastCalledWith({ description: '<p>A hook.</p><p></p><p>• First point</p><p></p><p>#one</p>' });
  expect(onBack).toHaveBeenCalledTimes(1);
});

it('says when it would replace a text', async () => {
  show({ description: '<p>Mine</p>' });
  press('Write description');
  expect(await screen.findByRole('button', { name: 'Replace my description' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Use this description' })).not.toBeInTheDocument();
});

it.each(['channel', 'pass'] as const)('writes for a %s with the writer they share', async (about) => {
  show({ about });
  fireEvent.change(screen.getByLabelText('Keywords'), { target: { value: 'one, two,' } });
  press('Write description');
  await screen.findByRole('button', { name: 'Use this description' });
  expect(getChannelDescription).toHaveBeenCalledWith('My clip', { keywords: ['one', 'two'], additionalInfo: '' });
  expect(screen.queryByText('Suggested title')).not.toBeInTheDocument();
});

it('needs a title first', () => {
  show({ title: ' ' });
  press('Write description');
  expect(screen.getByRole('alert')).toHaveTextContent('Give the video a title first.');
  expect(generateVideoDescription).not.toHaveBeenCalled();
});

it('says a failure, and keeps the suggestion that was there', async () => {
  show();
  press('Write description');
  await screen.findByText(/First point/);
  (generateVideoDescription as jest.Mock).mockRejectedValue(new Error('boom'));
  press('Write another');
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('The description couldn’t be written.'));
  expect(screen.getByText(/First point/)).toBeInTheDocument();
});
