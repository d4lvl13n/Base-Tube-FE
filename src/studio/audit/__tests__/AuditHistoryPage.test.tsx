import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ctrApi from '../../../api/ctr';
import AuditHistoryPage from '../../../components/pages/CTREngine/AuditHistoryPage';
import useCTREngine from '../../../hooks/useCTREngine';

jest.mock('../../../hooks/useCTREngine', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/ctr', () => ({ __esModule: true, default: { listChannelAudits: jest.fn() } }));
jest.mock('@clerk/clerk-react', () => ({}));

const rows = [
  { id: 7, thumbnailUrl: null, overallScore: '8.2', detectedNiche: 'gaming', createdAt: '2026-03-03T00:00:00Z' },
  { id: 6, thumbnailUrl: null, overallScore: 5.5, detectedNiche: 'travel', createdAt: '2026-03-01T00:00:00Z' },
];
const saved = { overallScore: 8.2, detectedNiche: 'gaming', strengths: [], weaknesses: [], suggestions: ['More contrast'] };
let engine: any;
const Where = () => { const location = useLocation(); return <output data-testid="where">{location.pathname + location.search}</output>; };
const open = async (path = '/ai-thumbnails/history', over = {}) => {
  engine = {
    isAuthenticated: true, isAnonymous: false, auditHistory: rows, auditHistoryPagination: { hasMore: false, offset: 2 }, isLoadingAuditHistory: false,
    loadAuditHistory: jest.fn().mockResolvedValue(undefined), loadAuditById: jest.fn().mockResolvedValue(saved), clearError: jest.fn(), error: null, ...over,
  };
  (useCTREngine as jest.Mock).mockReturnValue(engine);
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}><Where /><Routes>
    <Route path="/ai-thumbnails/history" element={<AuditHistoryPage />} /><Route path="*" element={null} />
  </Routes></MemoryRouter></QueryClientProvider>);
  await act(async () => undefined);
};
const where = () => screen.getByTestId('where').textContent;
const links = () => within(screen.getByRole('list', { name: 'Past audits' })).getAllByRole('link');

beforeEach(() => {
  (ctrApi.listChannelAudits as jest.Mock).mockResolvedValue([{ id: 'c1', channelTitle: 'Nina Bold', channelRef: '@nina', niche: 'gaming', createdAt: '2026-03-02T00:00:00Z' }]);
});

it('lists thumbnail and channel audits together, each one a link to its result', async () => {
  await open();
  expect(engine.loadAuditHistory).toHaveBeenCalledTimes(1);
  expect(links().map((link) => link.getAttribute('href'))).toEqual([
    '/ai-thumbnails/history?audit=7', '/ai-thumbnails/channel-audit?audit=c1', '/ai-thumbnails/history?audit=6',
  ]);
});

it('keeps the filters in the address, and with the audit that is opened', async () => {
  await open('/ai-thumbnails/history?show=thumbnails&category=Travel');
  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/ai-thumbnails/history?show=thumbnails&category=Travel&audit=6']);
});

it('opens a past audit beside the list; closing goes back to the list', async () => {
  await open();
  fireEvent.click(links()[0]);
  const panel = await screen.findByRole('dialog', { name: 'Thumbnail audit' });
  expect(await within(panel).findByRole('button', { name: 'Fix it in a project' })).toBeInTheDocument();
  expect(engine.loadAuditById).toHaveBeenCalledTimes(1);
  expect(engine.loadAuditById).toHaveBeenCalledWith(7);
  fireEvent.click(within(panel).getByRole('button', { name: /close/i }));
  await waitFor(() => expect(where()).toBe('/ai-thumbnails/history'));
});

it('an audit that cannot open says so and can be tried again', async () => {
  await open('/ai-thumbnails/history?audit=999', { loadAuditById: jest.fn().mockResolvedValueOnce(null).mockResolvedValue(saved) });
  expect(await screen.findByText('This audit couldn’t open.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('button', { name: 'Fix it in a project' })).toBeInTheDocument();
});

it('a failed list is not an empty one', async () => {
  (ctrApi.listChannelAudits as jest.Mock).mockResolvedValue([]);
  await open(undefined, { auditHistory: [], auditHistoryPagination: null, error: 'down' });
  expect(screen.queryByText('No audits yet')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(engine.loadAuditHistory).toHaveBeenCalledTimes(2);
});
