import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ctrApi from '../../../api/ctr';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { common } from '../../copy/common';
import AuditHistoryPage from '../../../components/pages/CTREngine/AuditHistoryPage';
import useCTREngine from '../../../hooks/useCTREngine';

jest.mock('../../../hooks/useCTREngine', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/ctr', () => ({ __esModule: true, default: { listChannelAudits: jest.fn(), getChannelAuditRequestStatus: jest.fn(), getChannelAudit: jest.fn(), auditChannel: jest.fn() } }));
jest.mock('../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { accountAudits: jest.fn() } }));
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
  await waitFor(() => expect(screen.queryByText(common.loading)).not.toBeInTheDocument());
};
const where = () => screen.getByTestId('where').textContent;
const links = () => within(screen.getByRole('list', { name: 'Past audits' })).getAllByRole('link');

beforeEach(() => {
  sessionStorage.clear();
  (thumbnailStudioApi.accountAudits as jest.Mock).mockResolvedValue({ items: [], nextCursor: null });
  (ctrApi.listChannelAudits as jest.Mock).mockResolvedValue([{ id: 'c1', channelTitle: 'Nina Bold', channelRef: '@nina', niche: 'gaming', createdAt: '2026-03-02T00:00:00Z' }]);
});

it('lists thumbnail and channel audits together, each one a link to its result', async () => {
  await open();
  expect(engine.loadAuditHistory).toHaveBeenCalledTimes(1);
  expect(links().map((link) => link.getAttribute('href'))).toEqual([
    '/ai-thumbnails/history?audit=7', '/ai-thumbnails/channel-audit?audit=c1', '/ai-thumbnails/history?audit=6',
  ]);
});

it('an audit made in a project shows its image, its exact time and its version, and leads back to it', async () => {
  const createdAt = '2026-03-04T10:32:00';
  (thumbnailStudioApi.accountAudits as jest.Mock).mockResolvedValue({ items: [{
    id: 'a1', projectId: 'p1', projectName: 'How I built a cabin', findingCount: 3, createdAt,
    version: { id: 'v2', kind: 'edit', createdAt: '2026-03-04T09:15:00', asset: { url: 'https://cdn.example/v2.png', width: 1280, height: 720 } },
  }], nextCursor: null });
  await open();
  const [first] = links();
  expect(first).toHaveAttribute('href', '/ai-thumbnails/projects/p1?version=v2&tab=audit');
  expect(first).toHaveTextContent(/How I built a cabin.*Mar 4, 2026, 10:32\sAM.*Edit, .*3 fixes/);
  expect(first.querySelector('img')).toHaveAttribute('src', 'https://cdn.example/v2.png');
});

it('an uploaded thumbnail keeps its small picture', async () => {
  await open(undefined, { auditHistory: [{ ...rows[0], imagePreview: 'data:image/webp;base64,AAAA' }] });
  expect(links()[0].querySelector('img')).toHaveAttribute('src', 'data:image/webp;base64,AAAA');
});

it('a channel audit in progress is first in the list, opens its page, and gives way to its report', async () => {
  jest.useFakeTimers();
  sessionStorage.setItem('bt.channelAudit.pending.v1:clerk:alice', JSON.stringify({ accountId: 'clerk:alice', requestKey: 'running-request-1', channel: 'https://www.youtube.com/@nina', startedAt: Date.now() - 120_000 }));
  (ctrApi.getChannelAuditRequestStatus as jest.Mock).mockResolvedValueOnce({ status: 'unknown', running: true }).mockResolvedValueOnce({ status: 'completed', auditId: 5 });
  (ctrApi.getChannelAudit as jest.Mock).mockResolvedValue({ schemaVersion: 2, id: 5 });
  await open(undefined, { auditHistory: [] });
  expect(links()[0]).toHaveAttribute('href', '/ai-thumbnails/channel-audit');
  expect(links()[0]).toHaveTextContent(/@nina.*In progress/);
  await act(async () => { jest.advanceTimersByTime(45_000); });
  expect(screen.queryByText('In progress')).not.toBeInTheDocument();
  expect(ctrApi.listChannelAudits).toHaveBeenCalledTimes(2);
  expect(ctrApi.auditChannel).not.toHaveBeenCalled();
  jest.useRealTimers();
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
