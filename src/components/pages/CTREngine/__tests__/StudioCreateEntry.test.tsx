import React, { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import GeneratePage from "../GeneratePage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import useCTREngine from "../../../../hooks/useCTREngine";
import { thumbnailStudioApi } from "../../../../api/thumbnailStudio";
import {
  loadStudioCreateDraft,
  saveStudioDraft,
  saveStudioCreateDraft,
  loadStudioDraft,
  StudioDraft,
} from "../../../../utils/studioDraft";
import { defaultStudioSettings, emptyStudioBrief } from "../../../../types/thumbnailStudio";
import { studioProject } from "../../../../tests/fixtures/studio";

jest.mock('../../../../studio/create/TemplateRow', () => ({ TemplateRow: () => null }));
jest.mock("../../../../hooks/useStudioAccount", () => ({
  useStudioAccount: () => "clerk:entry-owner",
}));
jest.mock("../../../../hooks/useCTREngine", () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock("../AIThumbnailsLayout", () => ({
  __esModule: true,
  default: ({ children }: any) => <main>{children}</main>,
}));
jest.mock("../../../../api/thumbnailPackaging", () => ({ thumbnailPackagingApi: { list: jest.fn(async () => []) } }));
jest.mock("../components/BuyCreditsModal", () => ({
  BuyCreditsModal: () => null,
}));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    profiles: jest.fn(),
    asset: jest.fn(),
    createProject: jest.fn(),
    upload: jest.fn(),
    createGeneration: jest.fn(),
    assetFromThumbnail: jest.fn(),
    importLegacyProfile: jest.fn(),
    quote: jest.fn(),
    start: jest.fn(),
    capabilities: jest.fn(),
  },
  studioError: (error: Error) => ({ code: "ERROR", message: error.message }),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
let access: any;
let draftSequence = 0;
const draft: StudioDraft = {
  videoTitle: "A saved idea",
  description: "What happens",
  creatorHook: "The discovery",
  direction: "Two objects",
  headline: "MY EXACT WORDS",
  format: "short",
  count: 3,
  quality: "low",
  includeFace: true,
  niche: "tech",
  savedStyleId: 42,
  savedStyleHasLogo: true,
  localFiles: [{ name: "product.png", purpose: "subject" }],
};
function Destination() {
  const location = useLocation();
  return (
    <pre data-testid="destination">
      {JSON.stringify({
        path: location.pathname + location.search,
        state: location.state,
      })}
    </pre>
  );
}
function CurrentLocation() {
  const location = useLocation();
  return <div data-testid="current-location">{location.pathname + location.search}</div>;
}
function open(path = "/ai-thumbnails/generate", state?: object) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}><StrictMode>
      <MemoryRouter
        initialEntries={[
          {
            pathname: path.split("?")[0],
            search: path.includes("?") ? `?${path.split("?")[1]}` : "",
            state,
          },
        ]}
      >
        <CurrentLocation />
        <Routes>
          <Route path="/ai-thumbnails/generate" element={<GeneratePage />} />
          <Route
            path="/ai-thumbnails/projects/:projectId"
            element={<Destination />}
          />
        </Routes>
      </MemoryRouter>
    </StrictMode></QueryClientProvider>,
  );
}
/** Opens one group of settings under the title. */
const settings = (name: string) => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${name}`) }));
const startFrom = async (source: string) => {
  fireEvent.keyDown(screen.getByRole("button", { name: "Add" }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: source }));
  // The two that need a file open the file window, right here.
  const file = source === "Script" ? new File(["hello"], "script.txt", { type: "text/plain" }) : new File(["x"], "old.png", { type: "image/png" });
  if (source !== "YouTube video") { expect(api.createProject).not.toHaveBeenCalled(); fireEvent.change(screen.getByLabelText(source), { target: { files: [file] } }); }
};
const added = { Script: { sourceContext: { scriptAssetId: "file-1" } }, "Existing thumbnail": { importedAssetId: "file-1", sourceContext: { imageAssetId: "file-1" } } } as Record<string, object>;
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  Object.defineProperty(global, "crypto", { configurable: true, value: { randomUUID: () => "44444444-4444-4444-8444-444444444444" } });
  api.createGeneration.mockResolvedValue({ projectId: studioProject().id, operationId: "op" });
  window.matchMedia = jest.fn(() => ({ matches: true })) as any;
  access = {
    isAuthenticated: true,
    isAnonymous: false,
    generatedConcepts: [],
    generationProgress: { status: "idle" },
    isLoadingQuota: false,
    niches: [],
  };
  (useCTREngine as jest.Mock).mockImplementation(() => access);
  api.profiles.mockResolvedValue({ items: [], nextCursor: null });
  api.createProject.mockResolvedValue(studioProject());
  api.upload.mockResolvedValue({ id: "file-1" } as never);
  api.assetFromThumbnail.mockResolvedValue({ id: "owned-style-asset" } as any);
  api.capabilities.mockResolvedValue({
    operations: { available: true, reason: null },
    pricing: { thumbnail: { generatePerImage: 12, editPerImage: 18, variationPerImage: 8 }, ctr: { audit: 2, auditWithPersonas: 3, generatePerConcept: 15 } },
  } as any);
});

it.each([
  ["Create 2 thumbnails 30 credits", "idea"],
  ["YouTube video", "youtube"],
  ["Existing thumbnail", "image"],
  ["Script", "script"],
])(
  "opens %s as a saved project and preserves the chosen source",
  async (label, source) => {
    open();
    expect(screen.getByRole("heading", { name: "What’s your video about?" })).toBeInTheDocument();
    expect(api.createProject).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Video title or idea/), {
      target: { value: "New video" },
    });
    if (source === "idea") fireEvent.click(await screen.findByRole("button", { name: label }));
    else await startFrom(label);
    const destination = JSON.parse((await screen.findByTestId("destination")).textContent!);
    expect(destination.path).toBe(`/ai-thumbnails/projects/${studioProject().id}${source === "idea" ? "" : source === "image" ? "?tab=edit" : `?source=${source}`}`);
    if (source === "idea") {
      expect(destination.state).toBeNull();
      expect(api.createProject).not.toHaveBeenCalled();
      expect(api.createGeneration).toHaveBeenCalledWith(expect.objectContaining({ briefInput: expect.objectContaining({ videoTitle: "New video" }), generation: { conceptCount: 2, quality: "high", expectedCredits: 30 } }), expect.any(String));
    } else {
      expect(destination.state.studioEntry.startGeneration).toBeUndefined();
      expect(api.createProject).toHaveBeenCalledTimes(1);
      expect(api.createProject).toHaveBeenCalledWith(expect.objectContaining({ name: "New video", ...added[label] }));
      // The details of a script are asked on arrival; a titled image is ready to edit.
      expect(destination.state.studioEntry.read).toEqual(source === "script" ? { scriptAssetId: "file-1" } : undefined);
      expect(api.createGeneration).not.toHaveBeenCalled();
    }
    expect(api.quote).not.toHaveBeenCalled();
    expect(api.start).not.toHaveBeenCalled();
  },
);

it.each(["YouTube video", "Script", "Existing thumbnail"])("can start from a %s before a title is known, and pays for nothing", async label => {
  open();
  expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeDisabled();
  await startFrom(label);
  const destination = JSON.parse((await screen.findByTestId("destination")).textContent!);
  expect(destination.state.studioEntry.startGeneration).toBeUndefined();
  expect(api.createProject).toHaveBeenCalledWith(expect.objectContaining({ name: "Untitled video", ...added[label] }));
  expect(destination.state.studioEntry.read).toEqual({ Script: { scriptAssetId: "file-1" }, "Existing thumbnail": { imageAssetId: "file-1" } }[label]);
  expect(api.quote).not.toHaveBeenCalled(); expect(api.start).not.toHaveBeenCalled();
});

it("fills the form with the brief a visitor wrote before signing up, and saves or starts nothing until Generate", async () => {
  const id = `visitor-${++draftSequence}`;
  saveStudioDraft(id, { ...draft, quality: "high", count: 3, textMode: "exact", layout: "before_after", niche: null, includeFace: false, savedStyleId: undefined, savedStyleHasLogo: false, localFiles: [] });
  const first = open("/ai-thumbnails/generate");
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue(draft.videoTitle);
  expect(screen.getByLabelText("Hook")).toHaveValue(draft.creatorHook);
  // The visitor's concept count; the price follows it (3 × 15).
  expect(await screen.findByRole("button", { name: "Create 3 thumbnails 45 credits" })).toBeEnabled();
  await waitFor(() => expect(loadStudioDraft(id)).toBeNull());
  expect(api.createProject).not.toHaveBeenCalled();
  expect(api.quote).not.toHaveBeenCalled();
  expect(api.start).not.toHaveBeenCalled();
  // It is now this account's create draft: a reload keeps it.
  first.unmount();
  open();
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue(draft.videoTitle);
  // One click saves it as a project and starts that generation there.
  fireEvent.click(await screen.findByRole("button", { name: "Create 3 thumbnails 45 credits" }));
  const destination = JSON.parse((await screen.findByTestId("destination")).textContent!);
  expect(destination.state).toBeNull();
  expect(api.createGeneration).toHaveBeenCalledTimes(1);
  expect(api.createGeneration.mock.calls[0][0]).toEqual(expect.objectContaining({
    briefInput: expect.objectContaining({
      videoTitle: draft.videoTitle,
      summary: draft.description,
      creatorHook: draft.creatorHook,
      visualDirection: draft.direction,
      outputFormat: "portrait",
      layout: "before_after",
      overrides: expect.objectContaining({ text: { mode: "exact", value: draft.headline } }),
    }),
  }));
});

it("does not consume the auth draft before the account is loaded", () => {
  const id = `auth-${++draftSequence}`;
  saveStudioDraft(id, draft);
  access.isAuthenticated = false;
  access.isAnonymous = false;
  open(`/ai-thumbnails/generate?draft=${id}`);
  expect(screen.getByRole("status")).toHaveTextContent("Loading your account");
  expect(loadStudioDraft(id)).not.toBeNull();
  expect(api.createProject).not.toHaveBeenCalled();
});

it("keeps an unsaved brief across a reload and clears it once its project exists", async () => {
  const first = open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Survives a reload" } });
  first.unmount();
  open();
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("Survives a reload");
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration.mock.calls[0][0]).toEqual(expect.objectContaining({ briefInput: expect.objectContaining({ videoTitle: "Survives a reload" }) }));
  expect(sessionStorage.getItem("thumbnail-studio:create:v1:clerk:entry-owner")).toBeNull();
});
it("lets a signed-in creator spend a grant without a subscription or checkout", async () => {
  access.usageAccess = { mode: "credits", creditInfo: { balance: 130, reserved: 0, available: 130 }, pricing: null };
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "The first video" } });
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration).toHaveBeenCalledTimes(1);
  expect(api.createGeneration.mock.calls[0][0].generation.expectedCredits).toBe(30);
});
it("disables Generate with the price and Buy credits when the balance does not cover it", async () => {
  access.usageAccess = { mode: "credits", creditInfo: { balance: 5, reserved: 0, available: 5 }, pricing: null };
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "New video" } });
  expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeDisabled();
  expect(await screen.findByRole("alert")).toHaveTextContent("Not enough credits");
  expect(screen.getByRole("button", { name: "Get credits" })).toBeInTheDocument();
  fireEvent.submit(screen.getByRole("form", { name: "Thumbnail details" }));
  expect(api.createProject).not.toHaveBeenCalled();
});

it("replays a lost response after reload with the same request key", async () => {
  api.createGeneration.mockRejectedValueOnce(new Error("Network interrupted"));
  const first = open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Durable request" } });
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByRole("alert");
  const [body, key] = api.createGeneration.mock.calls[0];
  first.unmount();
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration.mock.calls[1]).toEqual([body, key]);
  expect(api.createProject).not.toHaveBeenCalled();
});
it("sends one atomic request even if Create unmounts before the response", async () => {
  let resolve!: (value: any) => void;
  api.createGeneration.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const view = open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Leave immediately" } });
  const button = await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" });
  fireEvent.click(button); fireEvent.click(button);
  await waitFor(() => expect(api.createGeneration).toHaveBeenCalledTimes(1));
  view.unmount();
  resolve({ projectId: studioProject().id, operationId: "op" });
  expect(api.quote).not.toHaveBeenCalled();
  expect(api.start).not.toHaveBeenCalled();
});

 it("consumes a link idea ahead of both saved drafts and preserves edits after reload", async () => {
  saveStudioDraft("old-visitor", draft);
  saveStudioCreateDraft("clerk:entry-owner", { brief: { ...emptyStudioBrief(), videoTitle: "Old account idea", creatorHook: "Old hook" }, count: 3 });
  const view = open("/ai-thumbnails/generate?prompt=Floor%20is%20lava&site_ref=hero&video=abcdefghijk");
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("Floor is lava");
  expect(screen.getByLabelText("Hook")).toHaveValue("");
  expect(screen.getByTestId("current-location")).toHaveTextContent(/^\/ai-thumbnails\/generate\?video=abcdefghijk$/);
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "My edited lava idea" } });
  const cleanedUrl = screen.getByTestId("current-location").textContent!;
  view.unmount();
  open(cleanedUrl);
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("My edited lava idea");
  expect(api.createGeneration).not.toHaveBeenCalled();
 });
 it("an explicit visitor draft wins over the prompt and remains editable after refresh", () => {
  saveStudioDraft("chosen", draft);
  const view = open("/ai-thumbnails/generate?draft=chosen&prompt=Different&site_ref=footer");
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue(draft.videoTitle);
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Edited explicit draft" } });
  const cleanedUrl = screen.getByTestId("current-location").textContent!;
  expect(cleanedUrl).toBe("/ai-thumbnails/generate?draft=chosen");
  view.unmount();
  open(cleanedUrl);
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("Edited explicit draft");
 });
 it.each(["<script>alert(1)</script>", "a".repeat(600)])("treats a prompt as bounded plain text", prompt => {
  const view = open(`/ai-thumbnails/generate?prompt=${encodeURIComponent(prompt)}`);
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue(prompt.slice(0, 500));
  expect(view.container.querySelector("script")).toBeNull();
  expect(api.createGeneration).not.toHaveBeenCalled();
 });

it("shows automatic language by the title, follows edits and sends French on first generation", async () => {
  open();
  const title = screen.getByLabelText(/Video title or idea/);
  settings("Your video");
  const language = screen.getByRole("combobox", { name: "Language" });
  fireEvent.change(title, { target: { value: "How to make bread" } });
  expect(language).toHaveTextContent("Automatic: English");
  fireEvent.change(title, { target: { value: "Pourquoi mon pain au levain ne gonfle pas" } });
  expect(language).toHaveTextContent("Automatic: Français");
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration.mock.calls[0][0].briefInput).toMatchObject({ detectedLanguage: "fr", profile: null });
});

it("sends no color until one is chosen, then all of them, and none again after Automatic", async () => {
  const sent = async () => {
    fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
    await screen.findByTestId("destination");
    return api.createGeneration.mock.calls[0][0].briefInput.styleOverrides;
  };
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Bread" } });
  settings("Style");
  expect(screen.getByRole("radio", { name: "Automatic" })).toBeChecked();
  expect(screen.queryByLabelText("Main color")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "My choice" }));
  fireEvent.change(screen.getByLabelText("Main color"), { target: { value: "#ff0000" } });
  expect(screen.getByRole("button", { name: /^Style/ })).toHaveTextContent("Colors and lettering");
  fireEvent.click(screen.getByRole("radio", { name: "Automatic" }));
  expect(screen.getByRole("button", { name: /^Style/ })).not.toHaveTextContent("Colors and lettering");
  // Leaving an empty field asks for nothing.
  fireEvent.blur(screen.getByRole("textbox", { name: "Other rules" }));
  expect(screen.queryByRole("button", { name: "Reset style" })).not.toBeInTheDocument();
  // The choice comes back with "My choice", whole: what was on screen is what is sent.
  fireEvent.click(screen.getByRole("radio", { name: "My choice" }));
  const { secondaryColor, accentColor, lettering } = defaultStudioSettings().style;
  expect(await sent()).toMatchObject({ primaryColor: "#ff0000", secondaryColor, accentColor, lettering });
});

it("respects the selected profile then keeps an explicit language through edits and reload", async () => {
  const profile = {
    id: "channel", version: 1, name: "My channel", settings: { ...defaultStudioSettings(), language: "it" },
    youtubeChannelId: null, archived: false, isDefault: false, createdAt: "", updatedAt: "",
  };
  api.profiles.mockResolvedValue({ items: [profile], nextCursor: null });
  const page = open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Pain au levain" } });
  settings("Style");
  const channel = screen.getByRole("combobox", { name: "Channel style" });
  await waitFor(() => expect(channel).toBeEnabled());
  fireEvent.click(channel);
  fireEvent.click(screen.getByRole("option", { name: "My channel" }));
  settings("Your video");
  const language = screen.getByRole("combobox", { name: "Language" });
  expect(language).toHaveTextContent("Channel style: Italiano");
  fireEvent.click(language);
  fireEvent.click(screen.getByRole("option", { name: "Deutsch" }));
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "How to make bread" } });
  page.unmount();
  open();
  settings("Your video");
  expect(screen.getByRole("combobox", { name: "Language" })).toHaveTextContent("Deutsch");
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration.mock.calls[0][0].briefInput).toMatchObject({ overrides: { language: "de" }, profile: { id: "channel" } });
});

it("starts nothing on an incomplete YouTube link, and says why", async () => {
  open();
  const title = screen.getByLabelText(/Video title or idea/);
  fireEvent.change(title, { target: { value: "https://www.youtube.com/watch?v=" } });
  expect(await screen.findByText(/This YouTube link is incomplete/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Create 2 thumbnails/ })).toBeDisabled();
  fireEvent.change(title, { target: { value: "How to make bread" } });
  expect(screen.queryByText(/This YouTube link is incomplete/)).toBeNull();
  expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeEnabled();
});

it("leads to the free composition in one click, and says it is free", () => {
  open();
  expect(screen.getByRole("link", { name: "Compose with your own images Free" })).toHaveAttribute("href", "/ai-thumbnails/projects/compose");
});

it("retains the selected concept direction across reload and sends it in the first brief", async () => {
  const view = open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Bread" } });
  fireEvent.click(screen.getByRole("button", { name: "Number of thumbnails and ideas" }));
  expect(await screen.findByRole("radio", { name: "Different ideas" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Same idea, variations" }));
  view.unmount();
  open();
  fireEvent.click(screen.getByRole("button", { name: "Number of thumbnails and ideas" }));
  expect(await screen.findByRole("radio", { name: "Same idea, variations" })).toBeChecked();
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  fireEvent.click(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" }));
  await screen.findByTestId("destination");
  expect(api.createGeneration.mock.calls[0][0].briefInput.conceptMode).toBe("variations");
});

it("takes only the downloaded style into an empty brief and protects an existing draft", async () => {
  const account = "clerk:entry-owner";
  const state = { studioStyle: { account, assetId: "style-one" } };
  api.asset.mockResolvedValue({
    id: "style-one", originalName: "Downloaded thumbnail", kind: "image", purpose: "source_image",
    mime: "image/png", byteSize: 1024, width: 1280, height: 720, sha256: "hash",
    url: "https://example.com/image.png", urlExpiresAt: "2099-01-01T00:00:00Z",
  });
  const page = open("/ai-thumbnails/generate", state);
  expect(await screen.findByRole("img", { name: "Downloaded thumbnail" })).toBeInTheDocument();
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("");
  page.unmount();
  saveStudioCreateDraft(account, { brief: { ...emptyStudioBrief(), videoTitle: "Keep me" }, count: 2 });
  open("/ai-thumbnails/generate", state);
  expect(screen.getByLabelText(/Video title or idea/)).toHaveValue("Keep me");
  expect(screen.queryByRole("img", { name: "Downloaded thumbnail" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Use it" }));
  expect(await screen.findByRole("img", { name: "Downloaded thumbnail" })).toBeInTheDocument();
  expect(api.createGeneration).not.toHaveBeenCalled();
});

it("offers the video of a pasted YouTube link, and never uses the link as the title", async () => {
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "https://www.youtube.com/watch?v=abcdefghijk&t=12s" } });
  fireEvent.click(screen.getByRole("button", { name: "Use this video" }));
  const destination = JSON.parse((await screen.findByTestId("destination")).textContent!);
  expect(destination.path).toBe(`/ai-thumbnails/projects/${studioProject().id}?source=youtube&video=abcdefghijk`);
  expect(api.createProject).toHaveBeenCalledWith(expect.objectContaining({ name: "Untitled video", briefInput: expect.objectContaining({ videoTitle: "" }) }));
  expect(api.createGeneration).not.toHaveBeenCalled();
});

it("moves to the priced button on Enter, starts on Ctrl+Enter, and ignores Enter while a word is being composed", async () => {
  open();
  const title = screen.getByLabelText(/Video title or idea/);
  fireEvent.change(title, { target: { value: "Bread" } });
  const button = await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" });
  title.focus();
  fireEvent.keyDown(title, { key: "Enter", keyCode: 229 });
  expect(title).toHaveFocus();
  fireEvent.keyDown(title, { key: "Enter" });
  expect(button).toHaveFocus();
  expect(api.createGeneration).not.toHaveBeenCalled();
  fireEvent.keyDown(title, { key: "Enter", ctrlKey: true });
  await screen.findByTestId("destination");
  expect(api.createGeneration).toHaveBeenCalledTimes(1);
});

it("keeps Create off until the words to write exactly are given, and gives them back after trying a suggestion", async () => {
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Bread" } });
  const button = await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" });
  settings("Thumbnail");
  fireEvent.click(screen.getByRole("radio", { name: "My words" }));
  expect(button).toBeDisabled();
  expect(screen.getByText("Write your words, or let us suggest them.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Your words"), { target: { value: "NO KNEAD" } });
  expect(button).toBeEnabled();
  fireEvent.click(screen.getByRole("radio", { name: "Suggest" }));
  fireEvent.click(screen.getByRole("radio", { name: "My words" }));
  expect(screen.getByLabelText("Your words")).toHaveValue("NO KNEAD");
});

it("reads a YouTube link on Enter instead of paying for its address, and keeps the words written around one", async () => {
  const page = open();
  const title = screen.getByLabelText(/Video title or idea/);
  fireEvent.change(title, { target: { value: "https://youtu.be/abcdefghijk" } });
  // The paid button is not there: nothing can be bought for an address.
  expect(screen.queryByRole("button", { name: /^Create 2 thumbnails/ })).toBeNull();
  title.focus();
  fireEvent.keyDown(title, { key: "Enter", ctrlKey: true });
  await screen.findByTestId("destination");
  expect(api.createGeneration).not.toHaveBeenCalled();
  page.unmount();
  open();
  fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Bread like https://youtu.be/abcdefghijk" } });
  expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Use this video" }));
  await screen.findByTestId("destination");
  expect(api.createProject).toHaveBeenLastCalledWith(expect.objectContaining({ briefInput: expect.objectContaining({ videoTitle: "Bread like" }) }));
});

describe("the default channel style", () => {
  const account = "clerk:entry-owner";
  const channel = (over = {}) => ({
    id: "channel", version: 4, name: "My channel", settings: defaultStudioSettings(), youtubeChannelId: null, archived: false, isDefault: true, createdAt: "", updatedAt: "", ...over,
  });
  const create = async () => {
    fireEvent.change(screen.getByLabelText(/Video title or idea/), { target: { value: "Bread" } });
    const button = await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await screen.findByTestId("destination");
    return api.createGeneration.mock.calls[0][0].briefInput;
  };

  it("is followed by a new thumbnail, and alone is not a draft", async () => {
    api.profiles.mockResolvedValue({ items: [channel()], nextCursor: null });
    open();
    settings("Style");
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Channel style" })).toHaveTextContent("My channel"));
    expect(loadStudioCreateDraft(account)).toBeNull();
    expect(await create()).toMatchObject({ profile: { id: "channel", version: 4 } });
  });

  it("is not put back once None was chosen, even after a reload", async () => {
    api.profiles.mockResolvedValue({ items: [channel()], nextCursor: null });
    const page = open();
    settings("Style");
    const choice = screen.getByRole("combobox", { name: "Channel style" });
    await waitFor(() => expect(choice).toHaveTextContent("My channel"));
    fireEvent.click(choice);
    fireEvent.click(screen.getByRole("option", { name: "None" }));
    await waitFor(() => expect(loadStudioCreateDraft(account)).toMatchObject({ noStyle: true }));
    page.unmount();
    open();
    expect(await create()).toMatchObject({ profile: null });
  });

  it("of another day is used as it is today", async () => {
    saveStudioCreateDraft(account, { brief: { ...emptyStudioBrief(), profile: { id: "channel", version: 2 } }, count: 2 });
    api.profiles.mockResolvedValue({ items: [channel({ isDefault: false })], nextCursor: null });
    open();
    expect(await create()).toMatchObject({ profile: { id: "channel", version: 4 } });
  });
});

it("makes no project from a file that is too large, and says what to do", async () => {
  open();
  const file = new File(["x"], "old.png", { type: "image/png" });
  Object.defineProperty(file, "size", { value: 11 * 1024 * 1024 });
  fireEvent.change(screen.getByLabelText("Existing thumbnail"), { target: { files: [file] } });
  expect(await screen.findByRole("alert")).toHaveTextContent("Choose an image under 10 MB.");
  expect(api.upload).not.toHaveBeenCalled();
  expect(api.createProject).not.toHaveBeenCalled();
});
