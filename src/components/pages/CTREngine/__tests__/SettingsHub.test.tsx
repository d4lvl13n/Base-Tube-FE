import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SettingsPage from "../SettingsPage";
import useCTREngine from "../../../../hooks/useCTREngine";
import { thumbnailStudioApi } from "../../../../api/thumbnailStudio";
import { creditsApi } from "../../../../api/credits";
import { subscriptionsApi } from "../../../../api/subscriptions";
import { thumbnailPackagingApi } from "../../../../api/thumbnailPackaging";
import { defaultStudioSettings } from "../../../../types/thumbnailStudio";

jest.mock("@clerk/clerk-react", () => ({ useUser: () => ({ user: { primaryEmailAddress: { emailAddress: "alice@example.com" } } }) }));
jest.mock("../../../../hooks/useCTREngine", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../../../../hooks/useStudioCapabilities", () => ({
  useStudioPricing: () => ({
    ctr: { generatePerConcept: 15, audit: 2, auditWithPersonas: 5 },
    thumbnail: { generatePerImage: 15, editPerImage: 18, variationPerImage: 15 },
  }),
}));
jest.mock("../../../../hooks/useStudioBalance", () => ({
  useStudioBalanceLoadFailure: () => ({ failed: false, retrying: false, retry: jest.fn() }),
}));
jest.mock("../components/BuyCreditsModal", () => ({
  BuyCreditsModal: ({ isOpen }: any) => (isOpen ? <p>Credit packs</p> : null),
  formatMoney: (cents: number) => `$${(cents / 100).toFixed(2)}`,
}));
jest.mock("../../../../api/thumbnailPackaging", () => ({ thumbnailPackagingApi: { list: jest.fn(), remove: jest.fn() } }));
jest.mock("../../../../api/credits", () => ({ creditsApi: { getCreditLedger: jest.fn() } }));
// The plan: read from the cache in the tests that need one.
jest.mock("../../../../api/subscriptions", () => ({
  ...jest.requireActual("../../../../api/subscriptions"),
  subscriptionsApi: { getMe: jest.fn(), getPlans: jest.fn() },
}));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: { profiles: jest.fn(), patchProfile: jest.fn(), createProfile: jest.fn(), upload: jest.fn(), asset: jest.fn() },
  studioError: (e: any) => e?.response?.data?.error || { message: e?.message || "Failed" },
}));

const studio = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const credits = creditsApi as jest.Mocked<typeof creditsApi>;
const looks = thumbnailPackagingApi as jest.Mocked<typeof thumbnailPackagingApi>;
const profile = (overrides: Record<string, unknown> = {}) => ({
  id: "profile-1",
  version: 3,
  name: "Gaming",
  youtubeChannelId: null,
  settings: { ...defaultStudioSettings(), language: "fr", logoAssetId: "logo-1" },
  isDefault: true,
  archived: false,
  createdAt: "2026-09-01T10:00:00Z",
  updatedAt: "2026-09-01T10:00:00Z",
  ...overrides,
});
let engine: any;
let client: QueryClient;
const Location = () => <output data-testid="location">{useLocation().pathname + useLocation().search}</output>;
const show = (url: string) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/ai-thumbnails/settings" element={<><SettingsPage /><Location /></>} />
          <Route path="/ai-thumbnails/settings/:section" element={<><SettingsPage /><Location /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  window.matchMedia = jest.fn(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) as any;
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  engine = {
    isAuthenticated: true,
    isAnonymous: false,
    usageAccess: { mode: "credits", creditInfo: { available: 120, reserved: 15, balance: 135 }, pricing: null },
    isLoadingQuota: false,
    faceReference: null,
    isLoadingFaceReference: false,
    isUploadingFaceReference: false,
    uploadFaceReference: jest.fn(),
    deleteFaceReference: jest.fn(),
    error: null,
    errorDetail: null,
    clearError: jest.fn(),
  };
  (useCTREngine as jest.Mock).mockImplementation(() => engine);
  looks.list.mockResolvedValue([]);
  (subscriptionsApi.getMe as jest.Mock).mockReturnValue(new Promise(() => undefined));
  (subscriptionsApi.getPlans as jest.Mock).mockReturnValue(new Promise(() => undefined));
  credits.getCreditLedger.mockResolvedValue([]);
  studio.profiles.mockResolvedValue({ items: [profile()], nextCursor: null });
  studio.asset.mockResolvedValue({ id: "logo-1", url: "https://cdn.test/logo.png", originalName: "logo.png", urlExpiresAt: "2099-01-01T00:00:00Z" } as any);
});
afterEach(() => client.clear());

it("puts every creator setting in four sections, opening on the channel styles", async () => {
  show("/ai-thumbnails/settings");
  const nav = screen.getByRole("navigation", { name: "Settings" });
  expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Channel styles", "Your face", "Plan and credits", "Account"]);
  expect(within(nav).getByRole("link", { name: "Channel styles" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("heading", { name: "Channel styles" })).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: "Gaming" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "New channel style" })).toBeInTheDocument();
});

it.each([
  ["logos", "/ai-thumbnails/settings/style?profile=profile-1"],
  ["preferences", "/ai-thumbnails/settings/style?profile=profile-1"],
  ["subscription", "/ai-thumbnails/settings/credits?profile=profile-1"],
])("keeps the old address of %s working", (section, address) => {
  show(`/ai-thumbnails/settings/${section}?profile=profile-1`);
  expect(screen.getByTestId("location")).toHaveTextContent(address);
});

it("opens the channel style an address names, and keeps the open one in the address", async () => {
  show("/ai-thumbnails/settings/style?profile=profile-1");
  expect(await screen.findByRole("textbox", { name: "Name" })).toHaveValue("Gaming");
  // What was the Preferences section reads on the closed lines.
  expect(screen.getAllByText("Français")).not.toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "All channel styles" }));
  expect(screen.getByTestId("location")).toHaveTextContent(/^\/ai-thumbnails\/settings\/style$/);
  const card = screen.getByRole("button", { name: "Gaming" });
  expect(card).toHaveFocus();
  fireEvent.click(card);
  expect(screen.getByTestId("location")).toHaveTextContent("/ai-thumbnails/settings/style?profile=profile-1");
});

it("replaces a channel style's logo with the existing upload and profile endpoints", async () => {
  studio.upload.mockResolvedValue({ id: "logo-2", url: "https://cdn.test/logo-2.png" } as any);
  studio.patchProfile.mockResolvedValue(profile({ version: 4 }) as any);
  show("/ai-thumbnails/settings/style?profile=profile-1");
  const file = new File(["png"], "new-logo.png", { type: "image/png" });
  fireEvent.change(await screen.findByLabelText("Logo"), { target: { files: [file] } });
  await waitFor(() => expect(studio.upload).toHaveBeenCalledWith(file, "logo"));
  const save = screen.getByRole("button", { name: "Save channel style" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() =>
    expect(studio.patchProfile).toHaveBeenCalledWith("profile-1", 3, expect.objectContaining({
      settings: expect.objectContaining({ logoAssetId: "logo-2", language: "fr" }),
    })),
  );
  expect(await screen.findByRole("button", { name: "Gaming" })).toHaveFocus();
});

it("lists the saved looks and removes one only after asking", async () => {
  looks.list.mockResolvedValue([{ id: 7, name: "Neon", imageUrl: "https://cdn.test/neon.png" }]);
  looks.remove.mockResolvedValue(undefined);
  const changed = jest.fn();
  window.addEventListener("thumbnail-styles-changed", changed);
  show("/ai-thumbnails/settings/style");
  fireEvent.click(await screen.findByRole("button", { name: "Remove the look Neon" }));
  expect(looks.remove).not.toHaveBeenCalled();
  looks.list.mockResolvedValue([]);
  fireEvent.click(within(screen.getByRole("dialog", { name: "Remove Neon?" })).getByRole("button", { name: "Remove look" }));
  await waitFor(() => expect(looks.remove).toHaveBeenCalledWith(7));
  await waitFor(() => expect(screen.queryByText("Saved looks")).not.toBeInTheDocument());
  expect(changed).toHaveBeenCalledTimes(1);
  window.removeEventListener("thumbnail-styles-changed", changed);
});

it("shows the balance, live prices, top-ups and Buy credits", async () => {
  credits.getCreditLedger.mockResolvedValue([
    { id: 3, type: "capture", balanceDelta: -15, createdAt: "2026-09-20T10:00:00Z" },
    { id: 2, type: "purchase", balanceDelta: 200, createdAt: "2026-09-19T10:00:00Z", metadata: { priceCents: 1499, currency: "usd" } },
    { id: 1, type: "grant", balanceDelta: 20, createdAt: "2026-09-18T10:00:00Z", metadata: { source: "referral" } },
  ]);
  show("/ai-thumbnails/settings/credits");
  expect(screen.getByText("120")).toBeInTheDocument();
  const fact = (label: string) => screen.getByText(label).closest("div");
  expect(screen.getByText("Held for work in progress").closest("dt")!.nextSibling).toHaveTextContent("15");
  expect(fact("New thumbnail")).toHaveTextContent("15 credits");
  expect(fact("AI edit")).toHaveTextContent("18 credits");
  // Words inside the picture are drawn again by AI; words on a layer are only moved.
  expect(fact("Rewrite text that is part of the image")).toHaveTextContent("18");
  expect(fact("Change text that is a separate layer")).toHaveTextContent("Free");
  expect(fact("Compose with your own images")).toHaveTextContent("Free");
  expect(credits.getCreditLedger).toHaveBeenCalledWith({ limit: 100 });
  const purchase = (await screen.findByText("Credit pack")).closest("li")!;
  expect(purchase).toHaveTextContent("$14.99");
  expect(purchase).toHaveTextContent("+200");
  expect(screen.getByText("Referral reward")).toBeInTheDocument();
  // Credits held and spent by work are not purchases.
  expect(screen.queryByText("−15")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Buy credits" }));
  expect(screen.getByText("Credit packs")).toBeInTheDocument();
});

describe("the plan", () => {
  const plan = (subscription: Record<string, unknown> | null, rest: Record<string, unknown> = {}) =>
    client.setQueryData(["thumbnail-studio", "clerk:alice", "subscription"], {
      subscription: subscription && {
        planId: "creator", planName: "Creator", interval: "month", status: "active", currentPeriodStart: "2098-12-08T00:00:00Z",
        currentPeriodEnd: "2099-01-08T12:00:00Z", cancelAtPeriodEnd: false, nextInvoiceAt: "2099-01-08T12:00:00Z", amountCents: 2400, currency: "usd", ...subscription,
      },
      credits: { available: 120, subscription: { available: 100, expiresAt: "2099-01-08T12:00:00Z", lots: [{ available: 100, expiresAt: "2099-01-08T12:00:00Z" }] }, other: { available: 20 } },
      channelProfiles: { used: 1, limit: 1 },
      canSubscribe: false,
      trialEndsAt: null,
      ...rest,
    });
  beforeEach(() => { client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } } }); });

  it("says the price, the next payment and where the credits come from", () => {
    plan({});
    show("/ai-thumbnails/settings/credits");
    expect(screen.getByText("Current plan").nextSibling).toHaveTextContent("Creator, $24 a month");
    expect(screen.getByText("Next payment").nextSibling).toHaveTextContent(/^\$24 on .*2099/);
    expect(screen.getByText("Creator plan").nextSibling).toHaveTextContent(/^until .*2099.*100$/);
    expect(screen.getByText("Packs and gifts").nextSibling).toHaveTextContent("20");
    expect(screen.queryByText("Status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage or cancel" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Compare plans" })).toHaveAttribute("href", "/ai-thumbnails/pricing");
  });

  it("shows the credits of a free trial beside the packs, and no quota of videos", () => {
    plan({ status: "trialing" }, { trialEndsAt: "2099-01-03T12:00:00Z", videosRemaining: 2, videoCredits: 90,
      credits: { available: 448, subscription: { available: 180, expiresAt: "2099-01-03T12:00:00Z", lots: [] }, other: { available: 268 } } });
    show("/ai-thumbnails/settings/credits");
    expect(screen.getByText("Free trial").nextSibling).toHaveTextContent(/^until .*2099.*180$/);
    expect(screen.getByText("Packs and gifts").nextSibling).toHaveTextContent("268");
    expect(screen.getByText(/Then Creator costs \$24 a month\..*you pay nothing\./)).toBeInTheDocument();
    expect(screen.queryByText(/videos? left/i)).not.toBeInTheDocument();
  });

  it("asks for another card when a payment failed", () => {
    plan({ status: "past_due" });
    show("/ai-thumbnails/settings/credits");
    expect(screen.getByRole("alert")).toHaveTextContent("Your last payment failed.");
    expect(screen.getByRole("button", { name: "Update your card" })).toBeInTheDocument();
  });

  it("keeps the invoices of a plan that ended, and offers the plans to an account without one", () => {
    plan({ status: "canceled", currentPeriodEnd: "2026-01-08T12:00:00Z" }, { canSubscribe: true });
    const { unmount } = show("/ai-thumbnails/settings/credits");
    expect(screen.getByText("Status").nextSibling).toHaveTextContent(/^Ended/);
    expect(screen.getByRole("button", { name: "See past invoices" })).toBeInTheDocument();
    unmount();
    plan(null, { canSubscribe: true });
    show("/ai-thumbnails/settings/credits");
    expect(screen.getByText("No plan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/ai-thumbnails/pricing");
    expect(screen.queryByRole("button", { name: "See past invoices" })).not.toBeInTheDocument();
  });
});

it("links to the general base.tube account instead of repeating it", () => {
  show("/ai-thumbnails/settings/account");
  expect(screen.getByText("alice@example.com")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Name, photo and wallet" })).toHaveAttribute("href", "/profile");
  expect(screen.getByRole("link", { name: "Email and security" })).toHaveAttribute("href", "/profile/settings");
});

describe("the face photo", () => {
  it("shows an upload failure in plain words, without the technical status", () => {
    engine.error = "Your face photo was not saved. Please try again.";
    engine.errorDetail = "HTTP 503";
    show("/ai-thumbnails/settings/face");
    expect(screen.getByRole("alert")).toHaveTextContent("Your face photo was not saved. Please try again.");
    expect(screen.queryByText(/HTTP 503/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Face photo")).toBeEnabled();
  });

  it("uploads a photo, refuses another kind of file, and says what the photo is for", async () => {
    window.URL.createObjectURL = jest.fn(() => "blob:chosen");
    window.URL.revokeObjectURL = jest.fn();
    engine.uploadFaceReference.mockResolvedValue(undefined);
    show("/ai-thumbnails/settings/face");
    expect(screen.getByText("Only used for your thumbnails. Remove it any time.")).toBeInTheDocument();
    const input = screen.getByLabelText("Face photo");
    fireEvent.change(input, { target: { files: [new File(["gif"], "me.gif", { type: "image/gif" })] } });
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a PNG or JPEG photo up to 5 MB.");
    expect(engine.uploadFaceReference).not.toHaveBeenCalled();
    const photo = new File(["png"], "me.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [photo] } });
    await waitFor(() => expect(engine.uploadFaceReference).toHaveBeenCalledWith(photo));
    await waitFor(() => expect(window.URL.revokeObjectURL).toHaveBeenCalledWith("blob:chosen"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says when the preview did not load, and tries the next photo again", () => {
    engine.faceReference = { hasFaceReference: true, thumbnailUrl: "https://cdn.test/old.png" };
    const { unmount } = show("/ai-thumbnails/settings/face");
    fireEvent.error(screen.getByRole("img", { name: "Your face photo" }));
    expect(screen.getByText("Saved. The preview didn’t load.")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Your face photo" })).not.toBeInTheDocument();
    unmount();
    engine.faceReference = { hasFaceReference: true, thumbnailUrl: "https://cdn.test/new.png" };
    show("/ai-thumbnails/settings/face");
    expect(screen.getByRole("img", { name: "Your face photo" })).toBeInTheDocument();
  });

  it("removes the photo only after asking", async () => {
    engine.faceReference = { hasFaceReference: true, thumbnailUrl: "https://cdn.test/face.png" };
    engine.deleteFaceReference.mockResolvedValue(undefined);
    show("/ai-thumbnails/settings/face");
    expect(screen.getByRole("img", { name: "Your face photo" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(engine.deleteFaceReference).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog", { name: "Remove your face photo?" })).getByRole("button", { name: "Remove photo" }));
    await waitFor(() => expect(engine.deleteFaceReference).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

it("sends an unknown section back to the settings", () => {
  show("/ai-thumbnails/settings/billing");
  expect(screen.getByTestId("location")).toHaveTextContent(/^\/ai-thumbnails\/settings$/);
});
