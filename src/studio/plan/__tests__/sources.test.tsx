import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { youtubeAuthApi } from '../../../api/youtubeAuth';
import { AnalyticsSourceCTAs } from '../../../components/pages/CTREngine/components/AnalyticsSourceCTAs';
import { ChannelAuditConnectBanner } from '../../../components/pages/CTREngine/components/ChannelAuditConnectBanner';

jest.mock('../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn() } }));
const start = youtubeAuthApi.startOAuth as jest.Mock;

beforeEach(() => jest.clearAllMocks());

it('offers the connection and the file with the same weight', () => {
  const upload = jest.fn();
  render(<AnalyticsSourceCTAs onUpload={upload} />);
  const connect = screen.getByRole('button', { name: 'Connect YouTube' });
  const file = screen.getByRole('button', { name: 'Import a file' });
  expect(connect.className).toBe(file.className);
  fireEvent.click(file);
  expect(upload).toHaveBeenCalledTimes(1);
  expect(start).not.toHaveBeenCalled();
});

it('comes back to the channel audit after Google, and asks only once', async () => {
  start.mockReturnValue(new Promise(() => undefined));
  render(<ChannelAuditConnectBanner />);
  const connect = screen.getByRole('button', { name: 'Connect YouTube' });
  fireEvent.click(connect);
  fireEvent.click(connect);
  await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  expect(start).toHaveBeenCalledWith('audit');
});

it.each([
  [{ response: { status: 401 } }, /Sign in to Base.Tube first/],
  [new Error('offline'), /didn’t start\. Try again\./],
])('says what to do when the connection does not start', async (failure, text) => {
  start.mockRejectedValue(failure);
  render(<ChannelAuditConnectBanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Connect YouTube' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(text);
  expect(screen.getByRole('button', { name: 'Connect YouTube' })).toBeEnabled();
});

it.each([
  ['mismatched', /not about the channel you connected/, 'Connect another YouTube'],
  ['reauth_required', /access has expired/, 'Reconnect YouTube'],
] as const)('names the reason: %s', (status, text, button) => {
  render(<ChannelAuditConnectBanner connectionStatus={status as any} />);
  expect(screen.getByText(text)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: button })).toBeInTheDocument();
});
