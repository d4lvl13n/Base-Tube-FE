import React from "react";
import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChannelStyles } from "../../../../../studio/settings/ChannelStyles";
import { thumbnailPackagingApi } from "../../../../../api/thumbnailPackaging";
import { subscriptionsApi } from "../../../../../api/subscriptions";
import { thumbnailStudioApi } from "../../../../../api/thumbnailStudio";
import { defaultStudioSettings } from "../../../../../types/thumbnailStudio";
jest.mock("../../../../../hooks/useStudioAccount", () => ({
  useStudioAccount: () => "clerk:alice",
}));
jest.mock("../../../../../api/thumbnailPackaging", () => ({ thumbnailPackagingApi: { list: jest.fn() } }));
jest.mock("../../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    profiles: jest.fn(),
    patchProfile: jest.fn(),
    createProfile: jest.fn(),
    asset: jest.fn(),
    upload: jest.fn(),
    assetFromThumbnail: jest.fn(),
    importLegacyProfile: jest.fn(),
  },
  studioError: (e: any) => e.response?.data?.error || { message: e.message },
}));
// The plan (channel style limit): not read in these tests.
jest.mock("../../../../../api/subscriptions", () => ({
  ...jest.requireActual("../../../../../api/subscriptions"),
  subscriptionsApi: { getMe: jest.fn(), getPlans: jest.fn() },
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const looks = thumbnailPackagingApi as jest.Mocked<typeof thumbnailPackagingApi>;
let client: QueryClient;
const profile = {
  id: "profile-id",
  version: 1,
  name: "My channel",
  youtubeChannelId: null,
  settings: defaultStudioSettings(),
  isDefault: false,
  archived: false,
  createdAt: "2026-09-26T10:00:00Z",
  updatedAt: "2026-09-26T10:00:00Z",
};
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  api.profiles.mockResolvedValue({ items: [profile], nextCursor: null });
  api.asset.mockImplementation(async (id: string) => ({ id, url: `https://cdn.test/${id}.png`, urlExpiresAt: "2099-01-01T00:00:00Z" }) as any);
  looks.list.mockResolvedValue([]);
  (subscriptionsApi.getMe as jest.Mock).mockReturnValue(new Promise(() => undefined));
  (subscriptionsApi.getPlans as jest.Mock).mockReturnValue(new Promise(() => undefined));
});
afterEach(() => client.clear());

type Panel = React.ComponentProps<typeof ChannelStyles>;
const page = (props: Panel) => <QueryClientProvider client={client}><MemoryRouter><ChannelStyles {...props} /></MemoryRouter></QueryClientProvider>;
const show = (props: Panel = {}) => {
  const view = render(page(props));
  return { ...view, update: (next: Panel) => view.rerender(page(next)) };
};
const button = (name: string) => screen.getByRole("button", { name });
const open = async (name: string) => fireEvent.click(await screen.findByRole("button", { name }));
const nameField = () => screen.getByRole("textbox", { name: "Name" });
const save = () => fireEvent.click(button("Save channel style"));
/** The account is at the number of channel styles its plan includes. */
const atLimit = () => client.setQueryData(["thumbnail-studio", "clerk:alice", "subscription"], { subscription: null, channelProfiles: { used: 1, limit: 1 } });
const refusal = (code: string, details?: Record<string, unknown>) => ({ response: { status: 403, data: { error: { code, message: "Refused by the server", details } } } });

it("keeps conflicting changes and allows an explicit new copy", async () => {
  api.patchProfile.mockRejectedValue({ response: { data: { error: { code: "PROFILE_CHANGED", message: "The profile changed elsewhere" } } } });
  api.createProfile.mockResolvedValue({ ...profile, id: "copy" });
  show();
  await open("My channel");
  fireEvent.change(nameField(), { target: { value: "My local preferences" } });
  save();
  await screen.findByRole("button", { name: "Keep mine as a new one" });
  expect(screen.getByRole("alert")).toHaveTextContent("This channel style was changed somewhere else.");
  expect(nameField()).toHaveValue("My local preferences");
  expect(api.patchProfile).toHaveBeenCalledWith("profile-id", 1, expect.objectContaining({ name: "My local preferences" }));
  fireEvent.click(button("Keep mine as a new one"));
  save();
  await waitFor(() =>
    expect(api.createProfile).toHaveBeenCalledWith(expect.objectContaining({ name: "My local preferences (copy)", settings: profile.settings })),
  );
  await waitFor(() => expect(button("New channel style")).toBeEnabled());
});

it("after a conflict, can load the version that won and save over it", async () => {
  api.patchProfile.mockRejectedValueOnce({ response: { data: { error: { code: "PROFILE_CHANGED", message: "The profile changed elsewhere" } } } });
  show();
  await open("My channel");
  fireEvent.change(nameField(), { target: { value: "Mine" } });
  api.profiles.mockResolvedValue({ items: [{ ...profile, version: 2, name: "Theirs" }], nextCursor: null });
  save();
  fireEvent.click(await screen.findByRole("button", { name: "Discard mine, load the latest" }));
  expect(nameField()).toHaveValue("Theirs");
  api.patchProfile.mockResolvedValue({ ...profile, version: 3 });
  save();
  await waitFor(() => expect(api.patchProfile).toHaveBeenLastCalledWith("profile-id", 2, expect.objectContaining({ name: "Theirs" })));
});

it("keeps what is typed when the channel style was removed somewhere else", async () => {
  api.patchProfile.mockRejectedValue({ response: { data: { error: { code: "PROFILE_CHANGED", message: "The profile changed elsewhere" } } } });
  show();
  await open("My channel");
  fireEvent.change(nameField(), { target: { value: "Mine" } });
  api.profiles.mockResolvedValue({ items: [], nextCursor: null });
  save();
  expect(await screen.findByRole("button", { name: "Keep mine as a new one" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Discard mine, load the latest" })).not.toBeInTheDocument();
  expect(nameField()).toHaveValue("Mine");
});

describe("beside a project", () => {
  it("uses a channel style only after the creator chooses it", async () => {
    const apply = jest.fn().mockResolvedValue(undefined);
    show({ onApply: apply });
    await screen.findByRole("button", { name: "Use My channel" });
    expect(apply).not.toHaveBeenCalled();
    await open("Use My channel");
    await waitFor(() => expect(apply).toHaveBeenCalledWith({ id: "profile-id", version: 1 }));
    await waitFor(() => expect(button("New channel style")).toBeEnabled());
    fireEvent.click(button("No channel style"));
    await waitFor(() => expect(apply).toHaveBeenLastCalledWith(null));
    await waitFor(() => expect(button("New channel style")).toBeEnabled());
  });

  it("marks the one in use when the page says which", async () => {
    show({ onApply: jest.fn(), appliedId: "profile-id" });
    expect(await screen.findByRole("button", { name: "Use My channel" })).toHaveAttribute("aria-pressed", "true");
    expect(button("No channel style")).toHaveAttribute("aria-pressed", "false");
  });

  it("reads the list again when the chosen one changed in the meantime", async () => {
    const apply = jest.fn().mockRejectedValue({ response: { data: { error: { code: "PROFILE_CHANGED", message: "The profile changed elsewhere" } } } });
    show({ onApply: apply });
    api.profiles.mockResolvedValue({ items: [{ ...profile, version: 2 }], nextCursor: null });
    await waitFor(() => expect(api.profiles).toHaveBeenCalled());
    await open("Use My channel");
    expect(await screen.findByRole("alert")).toHaveTextContent("This channel style was changed somewhere else. Try again.");
    expect(api.profiles).toHaveBeenCalledTimes(2);
  });

  it("opens a new channel style with accepted suggestions, and says to check them", async () => {
    api.createProfile.mockResolvedValue(profile);
    const closed = jest.fn();
    const { update } = show({ onApply: jest.fn(), onCloseEditor: closed });
    await screen.findByRole("button", { name: "Use My channel" });
    const accepted = { language: "es", styleAssetId: "look-1", style: { ...profile.settings.style, primaryColor: "#00ff00" } };
    update({ onApply: jest.fn(), onCloseEditor: closed, acceptedStyle: accepted });
    expect(await screen.findByText("Check these suggestions before you save.")).toBeInTheDocument();
    fireEvent.change(nameField(), { target: { value: "Suggested" } });
    save();
    await waitFor(() => expect(api.createProfile).toHaveBeenCalledWith(expect.objectContaining({
      name: "Suggested",
      settings: expect.objectContaining({ language: "es", styleAssetId: "look-1", style: expect.objectContaining({ primaryColor: "#00ff00" }) }),
    })));
    await waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
  });

  it("opens the form with accepted suggestions even when the list did not load", async () => {
    api.profiles.mockRejectedValue(new Error("Network Error"));
    api.createProfile.mockResolvedValue(profile);
    show({ onApply: jest.fn(), acceptedStyle: { language: "fr", styleAssetId: "look-1" } });
    expect(await screen.findByRole("form", { name: "New channel style" })).toBeInTheDocument();
    fireEvent.change(nameField(), { target: { value: "Baking" } });
    save();
    await waitFor(() => expect(api.createProfile).toHaveBeenCalledWith(expect.objectContaining({ name: "Baking", settings: expect.objectContaining({ language: "fr", styleAssetId: "look-1" }) })));
  });

  it("offers the free suggestion for the look of a channel style", async () => {
    api.profiles.mockResolvedValue({ items: [{ ...profile, settings: { ...profile.settings, styleAssetId: "look-1" } }], nextCursor: null });
    show({ onApply: jest.fn(), describeAction: (id) => <button type="button">Describe {id}</button> });
    await open("Open My channel");
    expect(button("Describe look-1")).toBeInTheDocument();
  });

  it("at the limit, lets the creator give the accepted look to an existing channel style", async () => {
    atLimit();
    api.patchProfile.mockResolvedValue(profile);
    show({ onApply: jest.fn(), acceptedStyle: { styleAssetId: "downloaded-image" } });
    expect(await screen.findByText(/includes 1 channel style/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    fireEvent.click(button("Open My channel"));
    fireEvent.click(button("Use this image as its look"));
    expect(api.patchProfile).not.toHaveBeenCalled();
    save();
    await waitFor(() => expect(api.patchProfile).toHaveBeenCalledWith(profile.id, profile.version,
      expect.objectContaining({ settings: { ...profile.settings, styleAssetId: "downloaded-image" } })));
    expect(api.createProfile).not.toHaveBeenCalled();
  });
});

it("opens the channel style a link asks for, without the words of a project", async () => {
  show({ open: "profile-id" });
  expect(await screen.findByRole("form", { name: "My channel" })).toBeInTheDocument();
  expect(nameField()).toHaveValue("My channel");
  fireEvent.click(button("Cancel"));
  expect(await screen.findByRole("button", { name: "My channel" })).toHaveFocus();
  expect(screen.queryByRole("button", { name: /^Use / })).not.toBeInTheDocument();
});

it("loads a legacy font and saves the chosen lettering with its local overlay font", async () => {
  const legacy = { ...profile, settings: { ...profile.settings, style: { ...profile.settings.style, font: "DejaVu Serif" as const } } };
  delete legacy.settings.style.lettering;
  api.profiles.mockResolvedValue({ items: [legacy], nextCursor: null });
  api.patchProfile.mockResolvedValue(profile);
  show();
  await open("My channel");
  expect(screen.getByRole("combobox", { name: "Lettering" })).toHaveTextContent("Elegant serif");
  fireEvent.click(screen.getByRole("combobox", { name: "Lettering" }));
  expect(await screen.findAllByRole("option")).toHaveLength(8);
  expect(screen.queryByText("DejaVu Serif")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("option", { name: "Comic" }));
  save();
  await waitFor(() => expect(api.patchProfile).toHaveBeenCalledWith("profile-id", 1, expect.objectContaining({
    settings: expect.objectContaining({ style: expect.objectContaining({ lettering: "comic", font: "DejaVu Sans" }) }),
  })));
});

it("creates a channel style from a name alone, with heavy block lettering", async () => {
  api.createProfile.mockResolvedValue(profile);
  show();
  await open("New channel style");
  expect(nameField()).toHaveFocus();
  fireEvent.change(nameField(), { target: { value: "New channel" } });
  save();
  await waitFor(() => expect(api.createProfile).toHaveBeenCalledWith({
    name: "New channel",
    settings: expect.objectContaining({ style: expect.objectContaining({ lettering: "heavy_block", font: "DejaVu Sans" }) }),
    youtubeChannelId: null,
    isDefault: false,
  }));
});

it("shows what a channel style is to an account without one", async () => {
  api.profiles.mockResolvedValue({ items: [], nextCursor: null });
  show();
  expect(await screen.findByRole("heading", { name: "Thumbnails that look like your channel" })).toBeInTheDocument();
  await open("New channel style");
  expect(nameField()).toBeInTheDocument();
});

it("removes a channel style only after asking", async () => {
  api.patchProfile.mockResolvedValue({ ...profile, archived: true });
  show();
  await open("My channel");
  fireEvent.click(button("Remove channel style"));
  expect(api.patchProfile).not.toHaveBeenCalled();
  api.profiles.mockResolvedValue({ items: [], nextCursor: null });
  fireEvent.click(within(screen.getByRole("dialog", { name: "Remove My channel?" })).getByRole("button", { name: "Remove channel style" }));
  await waitFor(() => expect(api.patchProfile).toHaveBeenCalledWith("profile-id", 1, { archived: true }));
  await waitFor(() => expect(screen.queryByRole("form")).not.toBeInTheDocument());
});

describe("the plan's limit", () => {
  it("is said before a form is filled", async () => {
    atLimit();
    show();
    await open("New channel style");
    expect(screen.getByRole("alert")).toHaveTextContent("Your free account includes 1 channel style.");
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/ai-thumbnails/pricing");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("keeps what is typed when the server refuses a new one", async () => {
    api.createProfile.mockRejectedValue(refusal("PROFILE_LIMIT", { limit: 3, planId: "pro" }));
    show();
    await open("New channel style");
    fireEvent.change(nameField(), { target: { value: "Fourth" } });
    save();
    expect(await screen.findByRole("alert")).toHaveTextContent("Your plan includes 3 channel styles.");
    expect(nameField()).toHaveValue("Fourth");
  });

  it("shows the ones over it as read-only: neither opened nor used", async () => {
    api.profiles.mockResolvedValue({ items: [profile, { ...profile, id: "kept", name: "Kept", readOnly: true }], nextCursor: null });
    const { update } = show({ open: "kept" });
    expect(await screen.findByText("Read-only")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Kept/ })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Your plan doesn’t cover the read-only channel styles.");
    update({ onApply: jest.fn() });
    expect(await screen.findByRole("button", { name: "Use My channel" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Kept/ })).not.toBeInTheDocument();
  });
});

describe("the images", () => {
  const image = (name: string, type = "image/png") => new File(["x"], name, { type });

  it("uploads one, refuses another kind of file, and removes it", async () => {
    api.upload.mockResolvedValue({ id: "look-1", url: "https://cdn.test/look-1.png" } as any);
    api.createProfile.mockResolvedValue(profile);
    show();
    await open("New channel style");
    const look = screen.getByLabelText("Look to copy");
    fireEvent.change(look, { target: { files: [image("look.gif", "image/gif")] } });
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a PNG, JPEG or WebP image up to 10 MB.");
    expect(api.upload).not.toHaveBeenCalled();
    const file = image("look.png");
    fireEvent.change(look, { target: { files: [file] } });
    await waitFor(() => expect(api.upload).toHaveBeenCalledWith(file, "style"));
    fireEvent.click(await screen.findByRole("button", { name: "Remove look to copy" }));
    fireEvent.change(nameField(), { target: { value: "No look" } });
    save();
    await waitFor(() => expect(api.createProfile).toHaveBeenCalledWith(expect.objectContaining({ settings: expect.objectContaining({ styleAssetId: null }) })));
  });

  it("says why an upload failed and keeps the form", async () => {
    api.upload.mockRejectedValue({ message: "This file is too large. Choose a smaller one." });
    show();
    await open("My channel");
    fireEvent.change(screen.getByLabelText("Logo"), { target: { files: [image("logo.png")] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("This file is too large.");
    expect(button("Save channel style")).toBeEnabled();
  });

  it("takes the look of a saved thumbnail", async () => {
    looks.list.mockResolvedValue([{ id: 7, name: "Neon", imageUrl: "https://cdn.test/neon.png" }]);
    api.assetFromThumbnail.mockResolvedValue({ id: "neon-asset", url: "https://cdn.test/neon.png" } as any);
    api.patchProfile.mockResolvedValue(profile);
    show();
    await open("My channel");
    await open("Use the look Neon");
    await waitFor(() => expect(api.assetFromThumbnail).toHaveBeenCalledWith(7));
    await waitFor(() => expect(button("Save channel style")).toBeEnabled());
    save();
    await waitFor(() => expect(api.patchProfile).toHaveBeenCalledWith("profile-id", 1, expect.objectContaining({ settings: expect.objectContaining({ styleAssetId: "neon-asset" }) })));
  });

  it("brings in the saved face and logo without touching the language and the rules", async () => {
    const settings = { ...profile.settings, language: "fr", rules: { ...profile.settings.rules, additional: ["No arrows"] } };
    api.profiles.mockResolvedValue({ items: [{ ...profile, settings }], nextCursor: null });
    api.importLegacyProfile.mockResolvedValue({ settings: { ...defaultStudioSettings(), faceAssetId: "face-1" }, warnings: ["The saved logo could not be imported; upload it again."], importedAssets: [] });
    api.patchProfile.mockResolvedValue(profile);
    show();
    await open("My channel");
    fireEvent.click(button("Use my saved face, logo and colors"));
    expect(await screen.findByText("The saved logo could not be imported; upload it again.")).toBeInTheDocument();
    expect(api.importLegacyProfile).toHaveBeenCalledWith({ language: "fr", includeFace: true, includeLogo: true });
    save();
    await waitFor(() => expect(api.patchProfile).toHaveBeenCalledWith("profile-id", 1, expect.objectContaining({ settings: { ...settings, faceAssetId: "face-1" } })));
  });
});

it("loads the next channel styles after the first ones", async () => {
  api.profiles.mockResolvedValueOnce({ items: [profile], nextCursor: "next" }).mockResolvedValueOnce({ items: [{ ...profile, id: "second", name: "Second" }], nextCursor: null });
  show();
  await open("Show more channel styles");
  expect(await screen.findByRole("button", { name: "Second" })).toBeInTheDocument();
  expect(api.profiles).toHaveBeenLastCalledWith({ cursor: "next" });
  expect(screen.queryByRole("button", { name: "Show more channel styles" })).not.toBeInTheDocument();
});

it("says that the list did not load, and tries again", async () => {
  api.profiles.mockRejectedValueOnce(new Error("Network Error"));
  show();
  expect(await screen.findByRole("alert")).toHaveTextContent("Your channel styles couldn’t load.");
  fireEvent.click(button("Retry"));
  expect(await screen.findByRole("button", { name: "My channel" })).toBeInTheDocument();
});
