import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import AuditPage from '../../../components/pages/CTREngine/AuditPage';
import useCTREngine from '../../../hooks/useCTREngine';

jest.mock('../../../hooks/useCTREngine', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice', useStudioAccountState: () => ({ account: 'clerk:alice', resolved: true, email: null }) }));
jest.mock('@clerk/clerk-react', () => ({}));
jest.mock('../../../components/pages/CTREngine/components/BuyCreditsModal', () => ({ BuyCreditsModal: () => null }));

const pricing = { ctr: { audit: 2, auditWithPersonas: 3 } };
const access = (available: number, free = 0) => ({ mode: 'credits', creditInfo: { available }, pricing, freeAudits: { remaining: free } });
const result = { overallScore: 7, detectedNiche: 'tech', strengths: [], weaknesses: [], suggestions: ['More contrast'] };
let engine: any;
const setEngine = (over = {}) => {
  engine = {
    auditProgress: { status: 'idle' }, auditResult: null, auditContext: null, auditId: null, auditThumbnailUrl: null, youtubeMetadata: null,
    usageAccess: access(50), error: null, errorDetail: null, errorCode: null, isAnonymous: false, isAuthenticated: true,
    auditByUrl: jest.fn().mockResolvedValue(null), auditByFile: jest.fn().mockResolvedValue(null), auditByYouTube: jest.fn().mockResolvedValue(null), clearAuditResult: jest.fn(), clearError: jest.fn(), ...over,
  };
  (useCTREngine as jest.Mock).mockImplementation(() => engine);
};
let go: ReturnType<typeof useNavigate>;
const Where = () => { const location = useLocation(); go = useNavigate(); return <output data-testid="where">{location.pathname + location.search}</output>; };
const tree = (path: string) => (
  <QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}><Where /><Routes>
    <Route path="/ai-thumbnails/audit" element={<AuditPage />} /><Route path="*" element={null} />
  </Routes></MemoryRouter></QueryClientProvider>
);
const open = (path = '/ai-thumbnails/audit') => render(tree(path));
const where = () => screen.getByTestId('where').textContent;
const submit = () => screen.getByRole('button', { name: /^Audit thumbnail/ });
const image = '/ai-thumbnails/audit?url=https%3A%2F%2Fcdn.example%2Fa.jpg';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setEngine(); });

it('sends nothing, and says what is missing, until there is a thumbnail and a title', () => {
  open();
  expect(submit()).toBeDisabled();
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Video title' }), { key: 'Enter' });
  expect(screen.getByText('Add a thumbnail or a link.')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Video title' })).toHaveAccessibleDescription('Add the video title.');
  expect(engine.auditByUrl).not.toHaveBeenCalled();
});

it('starts one audit however often the button is clicked', async () => {
  let finish: (value: null) => void = () => undefined;
  engine.auditByUrl.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  open(image);
  fireEvent.change(screen.getByRole('textbox', { name: 'Video title' }), { target: { value: ' My title ' } });
  const button = submit();
  fireEvent.click(button);
  fireEvent.click(button);
  fireEvent.keyDown(button, { key: 'Enter' });
  expect(engine.auditByUrl).toHaveBeenCalledTimes(1);
  expect(engine.auditByUrl).toHaveBeenCalledWith('https://cdn.example/a.jpg', false, { title: 'My title' });
  await act(async () => finish(null));
});

it('takes a YouTube link without asking for its title, and prices the opinions', async () => {
  open();
  expect(submit()).toHaveAccessibleName(/2/);
  const link = screen.getByRole('textbox', { name: 'YouTube or image link' });
  fireEvent.change(link, { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
  fireEvent.keyDown(link, { key: 'Enter' });
  expect(screen.queryByRole('textbox', { name: 'Video title' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'Audience opinions' }));
  expect(submit()).toHaveAccessibleName(/3/);
  fireEvent.click(submit());
  await waitFor(() => expect(engine.auditByYouTube).toHaveBeenCalledWith('https://youtu.be/dQw4w9WgXcQ', true, {}));
});

it('moves on to the title once a link is taken, and never to the paid button', () => {
  open();
  const link = () => screen.getByRole('textbox', { name: 'YouTube or image link' });
  act(() => link().focus());
  fireEvent.change(link(), { target: { value: 'https://cdn.example/a.jpg' } });
  fireEvent.keyDown(link(), { key: 'Enter' });
  expect(screen.getByRole('textbox', { name: 'Video title' })).toHaveFocus();
  act(() => screen.getByRole('button', { name: 'Remove thumbnail' }).focus());
  fireEvent.click(screen.getByRole('button', { name: 'Remove thumbnail' }));
  act(() => link().focus());
  fireEvent.change(link(), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
  fireEvent.keyDown(link(), { key: 'Enter' });
  expect(screen.getByRole('form', { name: 'Thumbnail audit' })).toHaveFocus();
});

it('shows no price while free audits are left', () => {
  setEngine({ usageAccess: access(0, 1) });
  open(image);
  expect(submit()).toBeEnabled();
  expect(submit()).not.toHaveAccessibleName(/2/);
});

it('Enter in the title does not get past missing credits', () => {
  setEngine({ usageAccess: access(1) });
  open(image);
  const title = screen.getByRole('textbox', { name: 'Video title' });
  fireEvent.change(title, { target: { value: 'My title' } });
  fireEvent.keyDown(title, { key: 'Enter' });
  expect(engine.auditByUrl).not.toHaveBeenCalled();
});

it('gives a saved result its own address; Back returns to the form, Forward opens it in the history', async () => {
  const path = '/ai-thumbnails/audit';
  const view = open(path);
  engine = { ...engine, auditResult: result, auditId: 7 };
  view.rerender(tree(path));
  await waitFor(() => expect(where()).toBe('/ai-thumbnails/audit?id=7'));
  expect(screen.getByRole('button', { name: 'Fix it in a project' })).toBeInTheDocument();
  expect(engine.clearAuditResult).not.toHaveBeenCalled();
  act(() => go(-1));
  await waitFor(() => expect(engine.clearAuditResult).toHaveBeenCalledTimes(1));
  engine = { ...engine, auditResult: null, auditId: null };
  view.rerender(tree(path));
  expect(submit()).toBeInTheDocument();
  act(() => go(1));
  await waitFor(() => expect(where()).toBe('/ai-thumbnails/history?audit=7'));
});

it('an old address of a saved audit opens it in the history', async () => {
  open('/ai-thumbnails/audit?id=310');
  await waitFor(() => expect(where()).toBe('/ai-thumbnails/history?audit=310'));
});
