import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ctrApi from '../../../api/ctr';
import ChannelAuditPage from '../../../components/pages/CTREngine/ChannelAuditPage';
import { publicAudit } from '../testing/report';

let mockAccount = '';
jest.mock('@clerk/clerk-react', () => ({ useUser: () => ({ isLoaded: true, isSignedIn: true, user: { id: mockAccount } }) }));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: false, user: null, isRestoring: false }) }));
jest.mock('../../../hooks/useCTREngine', () => ({ __esModule: true, default: () => ({ usageAccess: null, isLoadingQuota: false, refreshQuota: jest.fn(), isAnonymous: false }) }));
jest.mock('../../../api/ctr', () => ({ __esModule: true, default: { listChannelAudits: jest.fn(), auditChannel: jest.fn(), getChannelAudit: jest.fn(), getChannelAuditRequestStatus: jest.fn() } }));
jest.mock('../../../api/thumbnailStudio', () => ({
  ...jest.requireActual('../../../api/thumbnailStudio'),
  thumbnailStudioApi: { channelContext: () => Promise.resolve({ videos: [], eligibleExperiments: [] }), channelProjects: jest.fn(), profiles: jest.fn() },
}));
const api = ctrApi as jest.Mocked<typeof ctrApi>;

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
/** The app is built again under the same router once the account is known: this button does the same. */
const Rebuilt = () => {
  const [generation, setGeneration] = React.useState(0);
  return (
    <>
      <button onClick={() => setGeneration((current) => current + 1)}>Rebuild the app</button>
      <Routes key={generation}><Route path="/ai-thumbnails/channel-audit" element={<ChannelAuditPage />} /></Routes>
    </>
  );
};
const show = (search = '') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
    <MemoryRouter initialEntries={[`/ai-thumbnails/channel-audit${search}`]}><Rebuilt /><Address /></MemoryRouter>
  </QueryClientProvider>,
);
const audit = async (channel: string) => {
  fireEvent.change(await screen.findByRole('textbox', { name: /YouTube channel/ }), { target: { value: channel } });
  fireEvent.click(screen.getByRole('button', { name: 'Audit channel' }));
};
const openVideos = async () => fireEvent.mouseDown(await screen.findByRole('tab', { name: 'Your videos' }), { button: 0 });

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  mockAccount = `page-${Math.random()}`;
  api.listChannelAudits.mockResolvedValue([{ id: 1, channelRef: '@garter', channelTitle: 'Garter', createdAt: '2026-10-03T00:00:00Z' }] as never);
  api.getChannelAudit.mockResolvedValue(publicAudit);
});

it('puts the saved report in the address, so a refresh or a link finds it again', async () => {
  api.auditChannel.mockResolvedValue(publicAudit);
  show();
  await audit('@garter');
  expect(await screen.findByRole('heading', { level: 1, name: 'Garter' })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId('address').textContent).toBe('/ai-thumbnails/channel-audit?audit=1'));
  expect(api.getChannelAudit).not.toHaveBeenCalled();
});

it('keeps a report that could not be saved on screen when the tab changes', async () => {
  api.auditChannel.mockResolvedValue({ ...publicAudit, id: undefined });
  show();
  await audit('@garter');
  await openVideos();
  expect(screen.getByRole('heading', { level: 1, name: 'Garter' })).toBeInTheDocument();
  expect(screen.getByText('Keep the authentic scene')).toBeInTheDocument();
  expect(api.auditChannel).toHaveBeenCalledTimes(1);
});

it('does not load the report again when the tab changes', async () => {
  show('?audit=1');
  await openVideos();
  expect(screen.getByTestId('address').textContent).toBe('/ai-thumbnails/channel-audit?audit=1&view=videos');
  expect(api.getChannelAudit).toHaveBeenCalledTimes(1);
});

it('comes back to an empty form from a report, without keeping its tab in the address', async () => {
  show('?audit=1&view=videos');
  fireEvent.click(await screen.findByRole('button', { name: 'Audit another channel' }));
  expect(await screen.findByRole('textbox', { name: /YouTube channel/ })).toHaveValue('');
  expect(screen.getByTestId('address').textContent).toBe('/ai-thumbnails/channel-audit');
});

it('audits the channel of the report again, with its goal, in one request', async () => {
  api.getChannelAudit.mockResolvedValue({ ...publicAudit, publicResearch: { ...publicAudit.publicResearch, creatorGoal: 'Relax on television' } });
  api.auditChannel.mockReturnValue(new Promise(() => undefined));
  show('?audit=1');
  fireEvent.click(await screen.findByRole('button', { name: 'Run fresh audit' }));
  expect(await screen.findAllByText('Auditing this channel…')).not.toHaveLength(0);
  expect(api.auditChannel).toHaveBeenCalledTimes(1);
  expect(api.auditChannel).toHaveBeenCalledWith('@garter', 'Relax on television', expect.any(String));
});

it('keeps what YouTube answered when the app is built again, until it is dismissed', async () => {
  sessionStorage.setItem(`bt.channelAudit.lastUrl:clerk:${mockAccount}`, '@garter');
  show('?ytLinked=1');
  expect(await screen.findByText('YouTube is connected')).toBeInTheDocument();
  expect(screen.getByTestId('address').textContent).toBe('/ai-thumbnails/channel-audit');
  fireEvent.click(screen.getByRole('button', { name: 'Rebuild the app' }));
  expect(await screen.findByText('YouTube is connected')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: /YouTube channel/ })).toHaveValue('@garter');
  expect(api.auditChannel).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  fireEvent.click(screen.getByRole('button', { name: 'Rebuild the app' }));
  expect(await screen.findByRole('textbox', { name: /YouTube channel/ })).toBeInTheDocument();
  expect(screen.queryByText('YouTube is connected')).not.toBeInTheDocument();
});

it('does not repeat an old YouTube answer on a plain visit', async () => {
  const first = show('?ytError=state');
  expect(await screen.findByText('YouTube wasn’t connected')).toBeInTheDocument();
  first.unmount();
  show();
  expect(await screen.findByRole('textbox', { name: /YouTube channel/ })).toBeInTheDocument();
  expect(screen.queryByText('YouTube wasn’t connected')).not.toBeInTheDocument();
});
