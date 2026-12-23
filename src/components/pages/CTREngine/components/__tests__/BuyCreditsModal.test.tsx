import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BuyCreditsModal } from "../BuyCreditsModal";
import { creditsApi } from "../../../../../api/credits";
import { subscriptionsApi } from "../../../../../api/subscriptions";
import { creditsReturnDestination, readPendingPaidAction } from "../../../../../utils/studioDraft";

jest.mock("../../../../../api/credits", () => ({
  creditsApi: { getPacks: jest.fn(), createCheckout: jest.fn() },
}));
jest.mock("../../../../../api/subscriptions", () => ({
  ...jest.requireActual("../../../../../api/subscriptions"),
  subscriptionsApi: {
    getPlans: jest.fn(),
    getMe: jest.fn(),
    createCheckout: jest.fn(),
    createPortal: jest.fn(),
    getUpgradePreview: jest.fn(),
    upgrade: jest.fn(),
  },
}));
const mockPricing = {
  ctr: { generatePerConcept: 15, audit: 2, auditWithPersonas: 5 },
  thumbnail: { generatePerImage: 15, editPerImage: 18, variationPerImage: 15 },
};
jest.mock("../../../../../hooks/useStudioCapabilities", () => ({ useStudioPricing: () => mockPricing }));
jest.mock("../../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../../../../../hooks/useStudioBalance", () => ({
  useStudioBalance: () => ({
    usageAccess: { mode: "credits", creditInfo: { available: 42, reserved: 0, balance: 42 }, pricing: null },
  }),
  notifyStudioUsageChanged: jest.fn(),
}));

const api = creditsApi as jest.Mocked<typeof creditsApi>;
const billing = subscriptionsApi as jest.Mocked<typeof subscriptionsApi>;
const packs = [
  { id: "starter", label: "Starter", credits: 100, priceCents: 999, currency: "usd" },
  { id: "pro", label: "Pro", credits: 200, priceCents: 1499, currency: "usd" },
];
const plan = (id: string, name: string, rank: number, videos: number, month: number, year: number, savings: number) => ({
  id, name, rank, videosPerMonth: videos, creditsPerMonth: videos * 90, channelProfiles: rank === 1 ? 1 : rank === 2 ? 3 : 10,
  highlights: [`${videos} videos`],
  prices: { month: { amountCents: month, currency: "usd" }, year: { amountCents: year, currency: "usd", monthlyEquivalentCents: Math.round(year / 12), savingsPercent: savings } },
});
const catalog = {
  videoCredits: 90,
  videoBreakdown: { concepts: 3, conceptCredits: 15, edits: 2, editCredits: 18, audits: 1, auditCredits: 2 },
  rolloverMonths: 1,
  free: { channelProfiles: 1 },
  plans: [plan("creator", "Creator", 1, 6, 2400, 19900, 31), plan("pro", "Pro", 2, 20, 4900, 39900, 32), plan("agency", "Agency", 3, 50, 9900, 79900, 33)],
};
const credits = { available: 42, subscription: { available: 0, expiresAt: null, lots: [] }, other: { available: 42 } };
const noPlan = { subscription: null, credits, videoCredits: 90, videosRemaining: 0, channelProfiles: { limit: 1, used: 0 }, canSubscribe: true, upgradeTo: null };
const onCreator = {
  ...noPlan,
  subscription: {
    planId: "creator", planName: "Creator", interval: "month", status: "active", currentPeriodStart: "2026-09-01T00:00:00Z",
    currentPeriodEnd: "2026-10-01T00:00:00Z", cancelAtPeriodEnd: false, nextInvoiceAt: "2026-10-01T00:00:00Z", amountCents: 2400, currency: "usd",
  },
  canSubscribe: false,
  upgradeTo: "pro",
};
const preview = { planId: "pro", interval: "month", amountDueCents: 1240, currency: "usd", prorationDate: 111, creditsAddedNow: 840 };
const generate = { id: "generate:3:high", label: "Create 3 thumbnails", credits: 45 };

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  window.matchMedia = jest.fn(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) as any;
  api.getPacks.mockResolvedValue(packs);
  billing.getPlans.mockResolvedValue(catalog as any);
  billing.getMe.mockResolvedValue(noPlan as any);
  // setupTests replaces window.location with a writable object.
  Object.assign(window.location, { pathname: "/ai-thumbnails/settings/credits", search: "", href: "http://localhost:3000/ai-thumbnails/settings/credits" });
});
afterEach(() => {
  client.clear();
  Object.assign(window.location, { pathname: "/", search: "", href: "http://localhost:3000" });
});

const open = (props: Partial<React.ComponentProps<typeof BuyCreditsModal>> = {}) => {
  const onClose = jest.fn();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <div data-testid="page" style={{ transform: "scale(1)" }}>
          <BuyCreditsModal isOpen onClose={onClose} {...props} />
        </div>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return onClose;
};

it("opens above the page in a portal with what each pack makes and one button that says what it buys", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
  // Rendered on document.body, never inside the (transformed) page that opened it.
  expect(within(screen.getByTestId("page")).queryByRole("dialog")).not.toBeInTheDocument();
  expect(dialog).toHaveTextContent("You have 42 credits");
  // The best value pack starts selected, so the usual purchase is one click.
  expect(await within(dialog).findByRole("radio", { name: /200 credits.*Best value.*Up to 13 thumbnails.*\$14\.99/ })).toBeChecked();
  expect(within(dialog).getByRole("button", { name: "Buy 200 credits for $14.99" })).toBeEnabled();
  fireEvent.click(within(dialog).getByRole("radio", { name: /100 credits.*Up to 6 thumbnails/ }));
  expect(within(dialog).getByRole("button", { name: "Buy 100 credits for $9.99" })).toBeInTheDocument();
  expect(within(dialog).getAllByRole("button", { name: /^(Buy|Start|Upgrade)/ })).toHaveLength(1);
  expect(dialog).toHaveTextContent("Secure payment by Stripe. You'll come back to this page.");
});

it("starts Stripe Checkout for the selected pack and returns to the same page", async () => {
  api.createCheckout.mockResolvedValue({ sessionId: "cs_1", url: "https://checkout.stripe.test/cs_1", pack: packs[1] });
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Buy 200 credits for $14.99" }));
  await waitFor(() => expect(api.createCheckout).toHaveBeenCalledWith("pro", "/ai-thumbnails/settings/credits", undefined));
  await waitFor(() => expect(window.location.href).toBe("https://checkout.stripe.test/cs_1"));
  expect(creditsReturnDestination()).toBe("/ai-thumbnails/settings/credits");
  // Stripe is opening: nothing can be bought twice and the dialog stays.
  expect(screen.getByRole("button", { name: "Buy 200 credits for $14.99" })).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(screen.getByRole("button", { name: "Buy 200 credits for $14.99" }));
  expect(api.createCheckout).toHaveBeenCalledTimes(1);
  screen.getAllByRole("radio").forEach((choice) => expect(choice).toBeDisabled());
});

it("shows the server's reason when checkout does not open, never the HTTP wording", async () => {
  api.createCheckout.mockRejectedValue({
    isAxiosError: true,
    message: "Request failed with status code 503",
    response: { status: 503, data: { success: false, error: { code: "STRIPE_UNAVAILABLE", message: "Payments are paused for a few minutes." } } },
  });
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Buy 200 credits for $14.99" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Payments are paused for a few minutes.");
  expect(screen.queryByText(/status code/)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Buy 200 credits for $14.99" })).toBeEnabled();
});

it("says in plain words when the packs do not load, and loads them again", async () => {
  api.getPacks.mockRejectedValueOnce({ isAxiosError: true, message: "Request failed with status code 500", response: { status: 500, data: {} } });
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("Credit packs did not load. Please try again.");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByRole("radio", { name: /200 credits/ })).toBeInTheDocument();
});

it("reads nothing before its first opening", () => {
  open({ isOpen: false });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(api.getPacks).not.toHaveBeenCalled();
  expect(billing.getMe).not.toHaveBeenCalled();
});

describe("not enough credits for an action", () => {
  beforeEach(() => {
    Object.assign(window.location, { pathname: "/ai-thumbnails/projects/project-1", search: "", href: "http://localhost:3000/ai-thumbnails/projects/project-1" });
  });

  it("offers an account without a plan the smallest one beside the packs, with its price on the button, remembering the action to resume", async () => {
    billing.createCheckout.mockResolvedValue({ url: "https://checkout.stripe.test/sub_1", sessionId: "cs_sub" });
    open({ pendingAction: generate });
    const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
    expect(dialog).toHaveTextContent("Create 3 thumbnails costs 45 credits. You have 42.");
    fireEvent.click(await within(dialog).findByRole("radio", { name: /540 credits every month.*Creator plan, up to 36 thumbnails.*\$24 ?\/month/ }));
    // Packs stay offered beside the plan; there is one button.
    expect(within(dialog).getByRole("radio", { name: /200 credits/ })).not.toBeChecked();
    expect(within(dialog).queryByRole("button", { name: /^Buy/ })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Start Creator for $24/month" }));
    await waitFor(() =>
      expect(billing.createCheckout).toHaveBeenCalledWith({ intent: "paid", planId: "creator", interval: "month", returnPath: "/ai-thumbnails/projects/project-1" }),
    );
    await waitFor(() => expect(window.location.href).toBe("https://checkout.stripe.test/sub_1"));
    expect(creditsReturnDestination()).toBe("/ai-thumbnails/projects/project-1");
    expect(readPendingPaidAction("/ai-thumbnails/projects/project-1")).toEqual({ ...generate, availableBefore: 42 });
  });

  it.each(["/ai-thumbnails/projects/project-1", "/ai-thumbnails/generate?draft=visitor-idea"])("carries %s through the trial checkout after sign-up", async returnPath => {
    const [pathname, search = ""] = returnPath.split("?");
    Object.assign(window.location, { pathname, search: search ? `?${search}` : "" });
    billing.getPlans.mockResolvedValue({ ...catalog, trial: { days: 7, videos: 2, credits: 180 } } as any);
    billing.getMe.mockResolvedValue({ ...noPlan, trialEligible: true } as any);
    billing.createCheckout.mockResolvedValue({ url: "https://checkout.stripe.test/trial_1", sessionId: "cs_trial", trialDays: 7 });
    open({ pendingAction: generate });
    const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
    const trial = await within(dialog).findByRole("radio", { name: /Try Creator free for 7 days.*180 credits\. Then \$24\/month\. Cancel before day 8 and you pay nothing\./ });
    // First in the window, before the packs, and never picked for the creator.
    expect(within(dialog).getAllByRole("radio")[0]).toBe(trial);
    expect(trial).not.toBeChecked();
    fireEvent.click(trial);
    fireEvent.click(within(dialog).getByRole("button", { name: "Start 7-day free trial" }));
    await waitFor(() =>
      expect(billing.createCheckout).toHaveBeenCalledWith({ planId: "creator", interval: "month", returnPath }),
    );
    await waitFor(() => expect(window.location.href).toBe("https://checkout.stripe.test/trial_1"));
    expect(creditsReturnDestination()).toBe(returnPath);
    expect(readPendingPaidAction(returnPath)).toEqual({ ...generate, availableBefore: 42 });
  });

  it("offers a subscriber the next plan with its charge read at once, upgrades on its button and hands the action back to the page", async () => {
    billing.getMe.mockResolvedValue(onCreator as any);
    billing.getUpgradePreview.mockResolvedValue(preview as any);
    billing.upgrade.mockResolvedValue({ ...onCreator, subscription: { ...onCreator.subscription, planId: "pro", planName: "Pro" }, upgradeTo: "agency" } as any);
    const onClose = open({ pendingAction: generate });
    const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
    // No first plan for a subscriber, and no "get price" step: what it adds and charges is there at once.
    fireEvent.click(await within(dialog).findByRole("radio", { name: /Upgrade to Pro.*840 credits now, then 1,800 a month.*\$12\.40 now.*then \$49\/month/ }));
    expect(billing.getUpgradePreview).toHaveBeenCalledWith("pro");
    expect(within(dialog).queryByRole("radio", { name: /every month/ })).not.toBeInTheDocument();
    expect(billing.upgrade).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Upgrade to Pro, pay $12.40 now" }));
    await waitFor(() => expect(billing.upgrade).toHaveBeenCalledWith({ planId: "pro", prorationDate: 111 }));
    expect(billing.upgrade).toHaveBeenCalledTimes(1);
    // The window closes; the page's own button (not run here) is offered again.
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(readPendingPaidAction("/ai-thumbnails/projects/project-1")).toEqual({ ...generate, availableBefore: 42 });
  });

  it("shows a changed upgrade amount on the same button, and the next click pays that amount", async () => {
    billing.getMe.mockResolvedValue(onCreator as any);
    billing.getUpgradePreview.mockResolvedValue(preview as any);
    billing.upgrade.mockRejectedValueOnce({
      response: { status: 409, data: { success: false, error: { code: "PRICE_CHANGED", message: "The amount changed.", details: { amountDueCents: 1310, currency: "usd", prorationDate: 222 } } } },
    });
    billing.upgrade.mockResolvedValueOnce({ ...onCreator, upgradeTo: "agency" } as any);
    open({ pendingAction: generate });
    fireEvent.click(await screen.findByRole("radio", { name: /Upgrade to Pro.*\$12\.40/ }));
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Pro, pay $12.40 now" }));
    const changed = await screen.findByRole("button", { name: "Upgrade to Pro, pay $13.10 now" });
    expect(billing.upgrade).toHaveBeenCalledTimes(1);
    fireEvent.click(changed);
    await waitFor(() => expect(billing.upgrade).toHaveBeenLastCalledWith({ planId: "pro", prorationDate: 222 }));
  });

  it("says a declined card plainly and points to billing", async () => {
    billing.getMe.mockResolvedValue(onCreator as any);
    billing.getUpgradePreview.mockResolvedValue(preview as any);
    billing.upgrade.mockRejectedValue({ response: { status: 402, data: { success: false, error: { code: "PAYMENT_FAILED", message: "Card declined" } } } });
    const onClose = open({ pendingAction: generate });
    fireEvent.click(await screen.findByRole("radio", { name: /Upgrade to Pro.*\$12\.40/ }));
    fireEvent.click(screen.getByRole("button", { name: "Upgrade to Pro, pay $12.40 now" }));
    expect(await screen.findByText("Your card was declined. Update it in Manage billing.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage billing" })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
    expect(readPendingPaidAction("/ai-thumbnails/projects/project-1")).toBeNull();
  });
});


it("marks a pack that would not cover the action, and links to the full comparison with the action remembered", async () => {
  Object.assign(window.location, { pathname: "/ai-thumbnails/projects/project-1", search: "" });
  open({ pendingAction: { id: "generate:10:high", label: "Create 10 thumbnails", credits: 150 } });
  const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
  expect(await within(dialog).findByRole("radio", { name: /100 credits.*Not enough for this/ })).toBeEnabled();
  expect(within(dialog).getByRole("radio", { name: /200 credits/ })).toHaveAccessibleName(expect.not.stringContaining("Not enough"));
  const compare = within(dialog).getByRole("link", { name: "Compare plans" });
  expect(compare).toHaveAttribute("href", "/ai-thumbnails/pricing?return=%2Fai-thumbnails%2Fprojects%2Fproject-1");
  fireEvent.click(compare);
  expect(readPendingPaidAction("/ai-thumbnails/projects/project-1")).toMatchObject({ id: "generate:10:high" });
});

it("says what a thumbnail, an edit and an audit each cost, or that they share the credits while that is unknown", async () => {
  open();
  const dialog = await screen.findByRole("dialog", { name: "Get more credits" });
  expect(dialog).toHaveTextContent("Edits and audits use the same credits as thumbnails.");
  expect(await within(dialog).findByText(/^Thumbnails, edits and audits use the same credits: 15 for a thumbnail, 18 for an edit, 2 or more for an audit\./)).toHaveTextContent("Pack credits never expire.");
});

it("works again after the browser's Back button from Stripe", async () => {
  api.createCheckout.mockResolvedValue({ sessionId: "cs_1", url: "https://checkout.stripe.test/cs_1", pack: packs[1] });
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Buy 200 credits for $14.99" }));
  await waitFor(() => expect(window.location.href).toBe("https://checkout.stripe.test/cs_1"));
  // The browser shows the page it kept, as it was left.
  act(() => { window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true })); });
  expect(screen.getByRole("button", { name: "Buy 200 credits for $14.99" })).toBeEnabled();
});

describe("an upgrade opened from the settings", () => {
  const onPro = { ...onCreator, subscription: { ...onCreator.subscription, planId: "pro", planName: "Pro", amountCents: 4900 }, upgradeTo: "agency" };
  const quotes = async (id: string) => (id === "pro" ? preview : { ...preview, planId: "agency", amountDueCents: 5000, prorationDate: 333, creditsAddedNow: 2000 }) as any;
  beforeEach(() => {
    billing.getMe.mockResolvedValue(onCreator as any);
    billing.getUpgradePreview.mockImplementation(quotes as any);
  });

  it("closes once paid, and a second click never buys the next plan up", async () => {
    billing.upgrade.mockResolvedValue(onPro as any);
    const onClose = open();
    fireEvent.click(await screen.findByRole("radio", { name: /Upgrade to Pro/ }));
    const button = screen.getByRole("button", { name: /Upgrade to Pro, pay/ });
    fireEvent.click(button);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    screen.queryAllByRole("button", { name: /Upgrade to .*pay/ }).forEach((next) => fireEvent.click(next));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    expect(billing.upgrade).toHaveBeenCalledTimes(1);
  });

  it("never shows one plan's changed amount on another plan", async () => {
    billing.upgrade.mockRejectedValueOnce({
      response: { status: 409, data: { success: false, error: { code: "PRICE_CHANGED", message: "x", details: { amountDueCents: 1310, currency: "usd", prorationDate: 222 } } } },
    });
    open();
    fireEvent.click(await screen.findByRole("radio", { name: /Upgrade to Pro/ }));
    fireEvent.click(screen.getByRole("button", { name: /Upgrade to Pro, pay/ }));
    await screen.findByRole("button", { name: "Upgrade to Pro, pay $13.10 now" });
    // The account moved to Pro elsewhere: the plan offered is now Agency.
    await act(async () => { client.setQueriesData({ predicate: (query) => (query.state.data as any)?.upgradeTo === "pro" }, onPro); });
    expect(await screen.findByRole("radio", { name: /Upgrade to Agency.*\$50/ })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("$13.10");
  });
});
