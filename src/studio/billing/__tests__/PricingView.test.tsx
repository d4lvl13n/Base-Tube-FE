import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { creditsApi } from '../../../api/credits';
import { subscriptionsApi } from '../../../api/subscriptions';
import { readPlanIntent } from '../../../utils/studioDraft';
import { readStudioAuthOrigin } from '../../../utils/studioAuth';
import { PricingView } from '../PricingView';

jest.mock('../../../api/credits', () => ({ creditsApi: { getPacks: jest.fn(), createCheckout: jest.fn() } }));
jest.mock('../../../api/subscriptions', () => ({
  ...jest.requireActual('../../../api/subscriptions'),
  subscriptionsApi: { getPlans: jest.fn(), getMe: jest.fn(), createCheckout: jest.fn(), createPortal: jest.fn(), getUpgradePreview: jest.fn(), upgrade: jest.fn() },
}));
let mockAccount = 'clerk:alice';
jest.mock('../../../hooks/useStudioAccount', () => ({
  useStudioAccount: () => mockAccount,
  useStudioAccountState: () => ({ account: mockAccount, resolved: true, email: null }),
}));
jest.mock('../../../hooks/useStudioCapabilities', () => ({ useStudioPricing: () => null }));
jest.mock('../../../hooks/useCTREngine', () => ({ __esModule: true, default: () => ({ usageAccess: null }) }));

const api = subscriptionsApi as jest.Mocked<typeof subscriptionsApi>;
const packsApi = creditsApi as jest.Mocked<typeof creditsApi>;
const plan = (id: string, name: string, rank: number, credits: number, month: number, year: number, savings: number) => ({
  id, name, rank, videosPerMonth: credits / 90, creditsPerMonth: credits, channelProfiles: rank === 1 ? 1 : 3, highlights: [],
  prices: { month: { amountCents: month, currency: 'usd' }, year: { amountCents: year, currency: 'usd', monthlyEquivalentCents: Math.round(year / 12), savingsPercent: savings } },
});
const catalog = {
  videoCredits: 90,
  videoBreakdown: { concepts: 3, conceptCredits: 15, edits: 2, editCredits: 18, audits: 1, auditCredits: 2 },
  rolloverMonths: 1,
  free: { channelProfiles: 1 },
  plans: [plan('creator', 'Creator', 1, 540, 2400, 19900, 31), plan('pro', 'Pro', 2, 1800, 4900, 39900, 32), plan('agency', 'Agency', 3, 4500, 9900, 79900, 33)],
};
const noPlan = { subscription: null, credits: { available: 0, subscription: { available: 0, expiresAt: null, lots: [] }, other: { available: 0 } }, videoCredits: 90, videosRemaining: 0, channelProfiles: { limit: 1, used: 0 }, canSubscribe: true, upgradeTo: null };
const onCreator = (interval: string) => ({
  ...noPlan,
  subscription: { planId: 'creator', planName: 'Creator', interval, status: 'active', currentPeriodStart: '2026-09-01T00:00:00Z', currentPeriodEnd: '2026-10-01T00:00:00Z', cancelAtPeriodEnd: false, nextInvoiceAt: null, amountCents: 2400, currency: 'usd' },
  canSubscribe: false,
  upgradeTo: 'pro',
});

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  mockAccount = 'clerk:alice';
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  api.getPlans.mockResolvedValue(catalog as any);
  api.getMe.mockResolvedValue(noPlan as any);
  api.getUpgradePreview.mockImplementation(async (planId: any) => ({ planId, interval: 'month', amountDueCents: 1240, currency: 'usd', prorationDate: 111, creditsAddedNow: 840 }) as any);
  packsApi.getPacks.mockResolvedValue([
    { id: 'starter', label: 'Starter', credits: 100, priceCents: 999, currency: 'usd' },
    { id: 'pro', label: 'Pro', credits: 200, priceCents: 1499, currency: 'usd' },
  ]);
});
afterEach(() => {
  client.clear();
  Object.assign(window.location, { pathname: '/', search: '', href: 'http://localhost:3000' });
});

const Where = () => <output data-testid="where">{useLocation().pathname + useLocation().search}</output>;
const show = (url = '/ai-thumbnails/pricing') =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}><PricingView /><Where /></MemoryRouter>
    </QueryClientProvider>,
  );
const column = (name: string) => screen.findByRole('article', { name });

it('compares the plans by the thumbnails they make, with the shared credits said once, monthly and yearly', async () => {
  show();
  expect(await column('Creator')).toHaveTextContent('$24/monthBilled monthly');
  for (const [name, count] of [['Creator', 36], ['Pro', 120], ['Agency', 300]] as const) {
    expect(within(await column(name)).getByText(`Up to ${count} thumbnails a month`)).toBeInTheDocument();
  }
  expect(screen.getAllByText(/Thumbnails, edits and audits use the same credits: 15 for a thumbnail, 18 for an edit, 2 or more for an audit\./)).toHaveLength(1);
  expect(screen.getByText(/carry over for 1 month\. Cancel any time\./)).toBeInTheDocument();

  // The period is in the address, so a shared link shows the same prices.
  fireEvent.click(screen.getByRole('radio', { name: /Yearly/ }));
  expect(await column('Creator')).toHaveTextContent('Billed $199 once a year');
  expect(screen.getByTestId('where')).toHaveTextContent('/ai-thumbnails/pricing?billing=year');
  for (const count of [36, 120, 300]) expect(screen.getByText(`Up to ${count} thumbnails a month`)).toBeInTheDocument();
});

it('opens checkout for the plan and the period on screen, back to the page that asked', async () => {
  api.createCheckout.mockResolvedValue({ url: 'https://checkout.stripe.test/sub_1', trial: false } as any);
  show(`/ai-thumbnails/pricing?billing=year&return=${encodeURIComponent('/ai-thumbnails/projects/project-1')}`);
  fireEvent.click(within(await column('Pro')).getByRole('button', { name: 'Start Pro' }));
  await waitFor(() => expect(window.location.href).toBe('https://checkout.stripe.test/sub_1'));
  expect(api.createCheckout).toHaveBeenCalledTimes(1);
  expect(api.createCheckout).toHaveBeenCalledWith({ intent: 'paid', planId: 'pro', interval: 'year', returnPath: '/ai-thumbnails/projects/project-1' });
  // One checkout at a time on the whole page.
  expect(screen.getByRole('button', { name: 'Start Creator' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Buy 200 credits for $14.99' })).toBeDisabled();
});

it('a subscriber sees their plan marked, the charge of an upgrade before the click, and starts on the period they pay at', async () => {
  api.getMe.mockResolvedValue(onCreator('month') as any);
  api.upgrade.mockResolvedValue({ ...onCreator('month'), subscription: { ...onCreator('month').subscription, planId: 'pro', planName: 'Pro' }, upgradeTo: 'agency' } as any);
  show();
  const own = await column('Creator');
  expect(within(own).getByText('Current plan')).toBeInTheDocument();
  expect(within(own).getByRole('button', { name: 'Manage or cancel' })).toBeEnabled();
  expect(screen.getByRole('radio', { name: 'Monthly' })).toBeChecked();
  const pro = await column('Pro');
  const upgrade = await within(pro).findByRole('button', { name: 'Upgrade to Pro, pay $12.40 now' });
  expect(pro).toHaveTextContent('Adds 840 credits, then $49/month');
  expect(api.upgrade).not.toHaveBeenCalled();
  fireEvent.click(upgrade);
  await waitFor(() => expect(api.upgrade).toHaveBeenCalledWith({ planId: 'pro', prorationDate: 111 }));
  expect(api.createCheckout).not.toHaveBeenCalled();
});

it('never offers a yearly price behind an upgrade that would charge the monthly one', async () => {
  api.getMe.mockResolvedValue(onCreator('month') as any);
  show('/ai-thumbnails/pricing?billing=year');
  expect(within(await column('Pro')).getByRole('button', { name: 'Switch to Pro' })).toBeEnabled();
  expect(within(await column('Creator')).getByRole('button', { name: 'Switch to yearly' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: /pay .* now/ })).not.toBeInTheDocument();
  expect(api.getUpgradePreview).not.toHaveBeenCalled();
});

it('starts a yearly subscriber on yearly prices', async () => {
  api.getMe.mockResolvedValue(onCreator('year') as any);
  show();
  await column('Creator');
  expect(screen.getByRole('radio', { name: /Yearly/ })).toBeChecked();
});

it('a visitor starts free, or picks a plan that is remembered through the sign-up; a pack brings them back here', async () => {
  mockAccount = 'anonymous';
  api.getPlans.mockResolvedValue({ ...catalog, welcome: { credits: 180, days: 30 } } as any);
  show('/ai-thumbnails/pricing?billing=year');
  const free = await column('Free');
  expect(free).toHaveTextContent('Up to 12 thumbnails');
  expect(free).toHaveTextContent('180 credits, once');
  expect(within(free).getByRole('link', { name: 'Create my first thumbnail' })).toHaveAttribute('href', '/ai-thumbnails/sign-up?start=free');
  expect(api.getMe).not.toHaveBeenCalled();
  fireEvent.click(within(await column('Creator')).getByRole('link', { name: 'Start Creator' }));
  expect(screen.getByTestId('where')).toHaveTextContent(/^\/ai-thumbnails\/sign-up$/);
  expect(readPlanIntent()).toMatchObject({ planId: 'creator', interval: 'year', trial: false });
  fireEvent.click(await screen.findByRole('link', { name: 'Buy 200 credits for $14.99' }));
  expect(readStudioAuthOrigin()).toMatchObject({ destination: '/ai-thumbnails/pricing' });
  expect(packsApi.createCheckout).not.toHaveBeenCalled();
});

it('says when checkout was left, when a plan exists already, and keeps the packs when the plans do not load', async () => {
  const { unmount } = show('/ai-thumbnails/pricing?checkout=cancelled');
  expect(await screen.findByText('You left checkout. Nothing was charged.')).toBeInTheDocument();
  api.createCheckout.mockRejectedValue({ isAxiosError: true, response: { status: 409, data: { success: false, error: { code: 'SUBSCRIPTION_EXISTS', message: 'x' } } } });
  fireEvent.click(within(await column('Creator')).getByRole('button', { name: 'Start Creator' }));
  const exists = await screen.findByRole('alert');
  expect(exists).toHaveTextContent('You already have a plan.');
  expect(within(exists).getByRole('button', { name: 'Manage or cancel' })).toBeInTheDocument();
  unmount();
  client.clear();
  api.getPlans.mockRejectedValue({ isAxiosError: true, message: 'Request failed with status code 503', response: { status: 503, data: {} } });
  show();
  expect(await screen.findByText('Plans did not load. Please try again.', undefined, { timeout: 3000 })).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Buy 200 credits for $14.99' })).toBeEnabled();
});
