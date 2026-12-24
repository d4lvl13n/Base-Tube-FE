import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GeneratePage from '../GeneratePage';
import StudioFunnelBridge from '../../../common/StudioFunnelBridge';
import useCTREngine from '../../../../hooks/useCTREngine';
import { thumbnailStudioApi } from '../../../../api/thumbnailStudio';
import { getWelcomeOffer } from '../../../../api/toolFunnel';
import { subscriptionsApi } from '../../../../api/subscriptions';
import { loadEmailGate, resetStudioFunnelForTests } from '../../../../utils/studioFunnel';
import { loadStudioDraft } from '../../../../utils/studioDraft';

jest.mock('../../../../hooks/useCTREngine', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'anonymous', useStudioAccountState: () => ({ account: 'anonymous', resolved: true, email: null }) }));
jest.mock('@clerk/clerk-react', () => ({}));
jest.mock('../../../../api/toolFunnel', () => ({ getWelcomeOffer: jest.fn(), confirmSignup: jest.fn(), getToolFingerprint: () => 'fingerprint-1' }));
jest.mock('../../../../api/subscriptions', () => ({ ...jest.requireActual('../../../../api/subscriptions'), subscriptionsApi: { getPlans: jest.fn() } }));
jest.mock('../../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { createProject: jest.fn(), quote: jest.fn(), start: jest.fn() }, studioError: jest.fn() }));
jest.mock('../AIThumbnailsLayout', () => ({ __esModule: true, default: ({ children }: any) => <>{children}</> }));
jest.mock('../StudioCreatePage', () => ({ __esModule: true, default: () => <p>Studio create screen</p> }));
jest.mock('../../../../studio/create/TemplateRow', () => ({ TemplateRow: () => null }));

const offer = getWelcomeOffer as jest.Mock;
const plans = subscriptionsApi.getPlans as jest.Mock;
const catalog = {
  videoCredits: 90,
  videoBreakdown: { concepts: 3, conceptCredits: 15, edits: 2, editCredits: 18, audits: 1, auditCredits: 2 },
  rolloverMonths: 1,
  free: { channelProfiles: 1 },
  trial: { days: 7, videos: 2, credits: 180 },
  plans: [],
};
const studio = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
let ctr: any;
let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  resetStudioFunnelForTests();
  window.matchMedia = jest.fn(() => ({ matches: true, addListener: jest.fn(), removeListener: jest.fn() })) as any;
  ctr = { isAuthenticated: false, isAnonymous: true, usageAccess: null, isLoadingQuota: false };
  (useCTREngine as jest.Mock).mockImplementation(() => ctr);
  offer.mockResolvedValue({ credits: 50, available: true, resetsAt: '2030-01-02T00:00:00.000Z' });
  plans.mockResolvedValue(catalog);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => client.clear());
const page = (path = '/ai-thumbnails/generate') => <QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><StudioFunnelBridge /><GeneratePage /></MemoryRouter></QueryClientProvider>;
const settings = (name: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }));
const createAccount = () => screen.getByRole('button', { name: 'Create a free account' });

it('sends signed-in creators to the Studio', () => {
  ctr = { isAuthenticated: true, isAnonymous: false, usageAccess: null, isLoadingQuota: false };
  render(page());
  expect(screen.getByText('Studio create screen')).toBeInTheDocument();
});
it('waits for the account before choosing a screen', () => {
  ctr = { isAuthenticated: false, isAnonymous: false, usageAccess: null, isLoadingQuota: false };
  render(page());
  expect(screen.getByRole('status')).toHaveTextContent('Loading your account');
  expect(screen.queryByRole('button', { name: 'Create a free account' })).not.toBeInTheDocument();
});

it('a visitor writes the brief on the same form, and the one button creates an account with the welcome credits it gets', async () => {
  render(page());
  expect(screen.getByRole('heading', { name: 'What’s your video about?' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Video title or idea'), { target: { value: 'Ocean music' } });
  expect(createAccount()).toBeEnabled();
  expect(await screen.findByText('New accounts get 50 free credits, enough for one thumbnail, one edit and an audit.')).toBeInTheDocument();
  // No free generation, no price, no account-only pickers, and nothing that bypasses the gate.
  expect(screen.queryByRole('button', { name: /^Create \d/ })).not.toBeInTheDocument();
  expect(screen.queryByText(/free generation/i)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Style' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Sign in/ })).not.toBeInTheDocument();
});

it('says when today’s welcome credits are all given, and promises no credits while the offer is unknown', async () => {
  offer.mockResolvedValue({ credits: 50, available: false, resetsAt: '2030-01-02T00:00:00.000Z' });
  const view = render(page());
  expect(await screen.findByText('Today’s welcome credits are all given. Create your account now and get them tomorrow.')).toBeInTheDocument();
  view.unmount();
  client.clear();
  offer.mockRejectedValue(new Error('Network Error'));
  render(page());
  await waitFor(() => expect(offer).toHaveBeenCalledTimes(2));
  expect(await screen.findByText(/^The account is free\./)).toBeInTheDocument();
  expect(screen.queryByText(/free credits/)).not.toBeInTheDocument();
});

it('without the welcome gift (the default), the button and the gate lead to the free trial, never to free credits', async () => {
  offer.mockResolvedValue({ credits: 0, available: false, resetsAt: '2030-01-02T00:00:00.000Z' });
  render(page());
  expect(
    await screen.findByText('The account is free. Then try any plan free for 7 days, with thumbnails for 2 videos included. Cancel before day 8 and you pay nothing.'),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Video title or idea'), { target: { value: 'A tiny balcony garden' } });
  fireEvent.click(createAccount());
  const gate = await screen.findByRole('dialog');
  expect(gate).toHaveTextContent('The account is free. After signing up, try any plan free for 7 days, with thumbnails for 2 videos included.');
  expect(gate).not.toHaveTextContent(/credits/);
});

it('opens the account gate for "generate", keeps the brief and starts nothing', async () => {
  render(page());
  fireEvent.change(screen.getByLabelText('Video title or idea'), { target: { value: 'Ocean music' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Short' }));
  settings('Thumbnail');
  fireEvent.click(screen.getByRole('radio', { name: 'My words' }));
  fireEvent.change(screen.getByLabelText('Your words'), { target: { value: 'CALM WAVES' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Before, after' }));
  fireEvent.click(screen.getByRole('button', { name: 'Number of thumbnails and ideas' }));
  fireEvent.click(await screen.findByRole('radio', { name: '3' }));
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  fireEvent.click(createAccount());
  const gate = await screen.findByRole('dialog');
  expect(gate).toHaveTextContent('Create your free account');
  expect(await within(gate).findByText('50 free credits')).toBeInTheDocument();
  expect(gate).toHaveTextContent('New accounts get 50 free credits once the email is verified.');
  expect(loadEmailGate()).toMatchObject({ phase: 'form', reason: 'generate', open: true });
  expect(loadStudioDraft()?.draft).toMatchObject({ videoTitle: 'Ocean music', format: 'short', headline: 'CALM WAVES', textMode: 'exact', layout: 'before_after', count: 3 });
  expect(studio.createProject).not.toHaveBeenCalled();
  expect(studio.quote).not.toHaveBeenCalled();
  expect(studio.start).not.toHaveBeenCalled();
  // Closed, the brief is still on the form and the button opens the gate again.
  fireEvent.click(within(gate).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByLabelText('Video title or idea')).toHaveValue('Ocean music');
  fireEvent.click(createAccount());
  expect(await screen.findByRole('dialog')).toHaveTextContent('Create your free account');
});

it('restores the visitor’s brief after a full remount and discards it on request', () => {
  const view = render(page());
  fireEvent.change(screen.getByLabelText('Video title or idea'), { target: { value: 'Keep my idea' } });
  settings('Thumbnail');
  fireEvent.click(screen.getByRole('radio', { name: 'My words' }));
  fireEvent.change(screen.getByLabelText('Your words'), { target: { value: 'EXACT WORDS' } });
  expect(loadStudioDraft()?.draft).toMatchObject({ videoTitle: 'Keep my idea', headline: 'EXACT WORDS', textMode: 'exact' });
  view.unmount();
  render(page());
  expect(screen.getByLabelText('Video title or idea')).toHaveValue('Keep my idea');
  expect(screen.getByLabelText('Your words')).toHaveValue('EXACT WORDS');
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByLabelText('Video title or idea')).toHaveValue('');
  expect(loadStudioDraft()).toBeNull();
});

it.each(['Floor is lava', '<script>alert(1)</script>', 'x'.repeat(600)])('imports a visitor link as plain text, then saves it before auth: %s', async prompt => {
  const view = render(page(`/ai-thumbnails/generate?prompt=${encodeURIComponent(prompt)}&site_ref=hero`));
  expect(screen.getByLabelText('Video title or idea')).toHaveValue(prompt.slice(0, 500));
  expect(view.container.querySelector('script')).toBeNull();
  fireEvent.change(screen.getByLabelText('Video title or idea'), { target: { value: 'Edited before sign-up' } });
  fireEvent.click(createAccount());
  await screen.findByRole('dialog');
  expect(loadStudioDraft()?.draft.videoTitle).toBe('Edited before sign-up');
});
