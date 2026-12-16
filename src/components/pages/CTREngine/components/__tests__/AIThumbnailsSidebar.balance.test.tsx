import SettingsSubscriptionSection from "../settings/SettingsSubscriptionSection";
import { subscriptionsApi } from "../../../../../api/subscriptions";
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AIThumbnailsSidebar from "../AIThumbnailsSidebar";
import { ctrApi } from "../../../../../api/ctr";
import { invalidateStudioBalance, useStudioBalance } from "../../../../../hooks/useStudioBalance";
jest.mock("../../../../../api/ctr", () => ({ ctrApi: { getQuota: jest.fn() }, formatQuotaLimit: (limit: number) => String(limit) }));
jest.mock("@clerk/clerk-react", () => ({ useAuth: () => ({ isSignedIn: true }) }));
jest.mock("../../../../../contexts/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
jest.mock("../../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../ReferralPanel", () => ({ __esModule: true, default: () => null }));
// The plan (channel profile limit, videos left): not read in these tests.
jest.mock("../../../../../api/subscriptions", () => ({
  ...jest.requireActual("../../../../../api/subscriptions"),
  subscriptionsApi: { getMe: jest.fn(() => new Promise(() => undefined)), getPlans: jest.fn(() => new Promise(() => undefined)) },
}));
const getQuota = ctrApi.getQuota as jest.Mock;
const credits = (available: number) => ({ mode: "credits", creditInfo: { available, balance: available, reserved: 0 }, pricing: null });
let client: QueryClient;
// Pages hand the shared balance to the layout, which hands it to the sidebar.
function Page() {
  const { usageAccess, isLoadingQuota } = useStudioBalance("clerk:alice");
  return <AIThumbnailsSidebar usageAccess={usageAccess} isLoadingQuota={isLoadingQuota} />;
}
beforeEach(() => {
  jest.clearAllMocks();
  window.matchMedia = jest.fn().mockReturnValue({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() });
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
});
afterEach(() => client.clear());
const show = () =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Page />
      </MemoryRouter>
    </QueryClientProvider>,
  );
it("says when the first balance read fails and loads it again on Retry", async () => {
  getQuota.mockRejectedValue(new Error("Network Error"));
  show();
  expect(await screen.findByText(/Couldn't load your credit balance/, {}, { timeout: 4000 })).toBeInTheDocument();
  getQuota.mockResolvedValue(credits(42));
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() => expect(screen.getByText("42")).toBeInTheDocument());
  expect(screen.queryByText(/Couldn't load your credit balance/)).not.toBeInTheDocument();
});
it("keeps the last balance and says nothing when a background refresh fails", async () => {
  getQuota.mockResolvedValue(credits(42));
  show();
  await waitFor(() => expect(screen.getByText("42")).toBeInTheDocument());
  getQuota.mockRejectedValue(new Error("Network Error"));
  await invalidateStudioBalance(client, "clerk:alice");
  // The refresh and its one retry both fail.
  await waitFor(() => expect(getQuota).toHaveBeenCalledTimes(3), { timeout: 4000 });
  await waitFor(() => expect(client.getQueryState(["thumbnail-studio", "usage", "clerk:alice"])?.status).toBe("error"));
  expect(screen.getByText("42")).toBeInTheDocument();
  expect(screen.queryByText(/Couldn't load your credit balance/)).not.toBeInTheDocument();
});


it('keeps the total thumbnail allowance separate from trial and pack credits', async () => {
  const trial = { subscription: { planName: 'Creator', status: 'trialing' }, canSubscribe: false,
    videosRemaining: 2, videoCredits: 90,
    credits: { available: 448, subscription: { available: 180, expiresAt: '2026-11-09T12:03:15Z', lots: [] }, other: { available: 268 } } };
  (subscriptionsApi.getMe as jest.Mock).mockResolvedValue(trial);
  getQuota.mockResolvedValue({ ...credits(448), pricing: { ctr: { generatePerConcept: 15, audit: 2 } } });
  show();
  expect(await screen.findByText('Up to 29 AI thumbnails with your balance')).toBeInTheDocument();
  const detail = await screen.findByRole('button', { name: '180 credits left in your trial' });
  fireEvent.click(detail);
  expect(screen.getByText('268 from packs and gifts, no expiry')).toBeInTheDocument();
  expect(screen.getByText('Credits are shared across thumbnails, AI edits and audits.')).toBeInTheDocument();
  expect(screen.queryByText(/videos left/)).not.toBeInTheDocument();
});


it('subscription settings show trial credits and shared usage instead of a video quota', async () => {
  (subscriptionsApi.getMe as jest.Mock).mockResolvedValue({
    subscription: { planName: 'Creator', status: 'trialing', interval: 'month', amountCents: 2400, currency: 'usd', currentPeriodEnd: '2026-11-09T12:03:15Z' },
    canSubscribe: false, videosRemaining: 2, videoCredits: 90, channelProfiles: { used: 0, limit: 1 },
    credits: { available: 448, subscription: { available: 180, expiresAt: '2026-11-09T12:03:15Z', lots: [] }, other: { available: 268 } }
  });
  render(<QueryClientProvider client={client}><MemoryRouter><SettingsSubscriptionSection /></MemoryRouter></QueryClientProvider>);
  expect(await screen.findByText('180 credits left in your trial')).toBeInTheDocument();
  expect(screen.queryByText('Videos left')).not.toBeInTheDocument();
  expect(screen.getByText(/Credits are shared across thumbnails, AI edits and audits/)).toBeInTheDocument();
});

it('separates expiring welcome credits from packs even without a subscription', async () => {
  (subscriptionsApi.getMe as jest.Mock).mockResolvedValue({
    subscription: null, canSubscribe: true, videosRemaining: 0, videoCredits: 90,
    credits: { available: 200, subscription: { available: 0, expiresAt: null, lots: [] },
      welcome: { available: 180, expiresAt: '2027-01-17T15:00:00Z' }, other: { available: 20 } },
  });
  getQuota.mockResolvedValue(credits(200));
  show();
  fireEvent.click(await screen.findByRole('button', { name: /180 welcome credits, valid until/ }));
  expect(screen.getByText('20 from packs and gifts, no expiry')).toBeInTheDocument();
  expect(screen.queryByText(/0 from your subscription/)).not.toBeInTheDocument();
});
