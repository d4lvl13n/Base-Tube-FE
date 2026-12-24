import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StudioProjectPage from "../StudioProjectPage";
import {
  thumbnailStudioApi,
  downloadStudioBlob,
} from "../../../../api/thumbnailStudio";
import { studioProject, studioOperation, projectId } from "../../../../tests/fixtures/studio";
import { useStudioStartAvailability } from "../../../../hooks/useStudioCapabilities";
import { defaultStudioSettings } from "../../../../types/thumbnailStudio";
import { tips } from "../../../../studio/copy/tips";
import type { StudioAudit, StudioOperation, StudioProject, StudioQuoteInput } from "../../../../types/thumbnailStudio";
jest.mock("../../../../api/ctr", () => ({ ctrApi: { applyFinalAdjustments: jest.fn(), auditThumbnail: jest.fn(), getQuota: jest.fn() } }));
jest.mock("../../../../api/thumbnail", () => ({ thumbnailApi: { editThumbnail: jest.fn() } }));
jest.mock("../../../../api/thumbnailPackaging", () => ({ thumbnailPackagingApi: { list: jest.fn().mockResolvedValue([]) } }));
jest.mock("../../../../api/galleryThumbnails", () => ({ downloadGalleryThumbnail: jest.fn() }));
jest.mock("@clerk/clerk-react", () => ({
  SignInButton: ({ children }: any) => children,
}));
jest.mock("../../../../hooks/useStudioAccount", () => ({
  useStudioAccount: () => "clerk:alice",
}));
jest.mock("../../../../hooks/useCTREngine", () => ({
  __esModule: true,
  default: () => ({
    isAuthenticated: true,
    isLoadingQuota: false,
    niches: [],
    usageAccess: {
      mode: "credits",
      creditInfo: { balance: 100, reserved: 0, available: 100 },
    },
  }),
}));
let mockCapabilities: { validation: boolean } | undefined;
// The server's catalog: a thumbnail is 15 credits at any quality, an edit 18, an audit 2 (3 with personas).
const catalog = {
  thumbnail: { generatePerImage: 12, editPerImage: 18, variationPerImage: 8 },
  ctr: { audit: 2, auditWithPersonas: 3, generatePerConcept: 15 },
};
jest.mock("../../../../hooks/useStudioCapabilities", () => ({
  useStudioStartAvailability: jest.fn(),
  useStudioPricing: () => catalog,
  useStudioCapabilities: () => ({ data: mockCapabilities }),
  studioStartUnavailableMessage: (reason: string | null) =>
    reason === "paused" ? "Starting new work is paused for now. Your work is saved. Try again later." : "Starting new work is temporarily unavailable. Your work is saved. Try again in a few minutes.",
}));
jest.mock("../AIThumbnailsLayout", () => ({
  __esModule: true,
  default: ({ children }: any) => <main>{children}</main>,
}));
// The plan (channel style limit): not read in these tests.
jest.mock("../../../../api/subscriptions", () => ({
  ...jest.requireActual("../../../../api/subscriptions"),
  subscriptionsApi: { getMe: jest.fn(() => new Promise(() => undefined)), getPlans: jest.fn(() => new Promise(() => undefined)) },
}));
jest.mock("../components/BuyCreditsModal", () => ({ BuyCreditsModal: ({ isOpen }: any) => (isOpen ? <p>Credit packs</p> : null) }));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    project: jest.fn(),
    asset: jest.fn(),
    exportVersion: jest.fn(),
    profiles: jest.fn().mockResolvedValue({ items: [], nextCursor: null }),
    createProfile: jest.fn(),
    quote: jest.fn(),
    operation: jest.fn(),
    start: jest.fn(),
    patchProject: jest.fn(),
    saveValidationFeedback: jest.fn(),
    upload: jest.fn(),
    importVersion: jest.fn(),
    youtubeSource: jest.fn(),
    audits: jest.fn(),
    setVersionTitle: jest.fn(),
  },
  downloadStudioBlob: jest.fn(),
  studioError: (e: any) => ({ code: "ERROR", message: e.message }),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
let client: QueryClient;
let project: StudioProject;
/** Operations the fake server knows, by ID. */
let operations: Map<string, StudioOperation>;
let sequence = 0;
let keys = 0;
const price = (item: StudioQuoteInput["items"][number]) =>
  item.action === "generate" ? 15 : item.action === "edit" ? 18 : item.action === "audit" ? (item.input.includePersonas ? 3 : 2) : 0;
/** The server's quote: the catalog price of every item. */
function quoteOf(input: StudioQuoteInput, extra = 0): StudioOperation {
  const id = `dddddddd-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
  const items = input.items.map((item, i) => ({
    ...studioOperation().items[0],
    ...item,
    id: `${id}-item-${i}`,
    quotedCredits: price(item),
    retryOfItemId: input.retryOfItemId ?? null,
  }));
  const op = studioOperation({ id, items, quotedCredits: items.reduce((sum, item) => sum + item.quotedCredits, 0) + extra });
  operations.set(id, op);
  return op;
}
function startOf(id: string): StudioOperation {
  const op = operations.get(id)!;
  const started = { ...op, state: "running" as const, startedAt: new Date().toISOString(), items: op.items.map((item) => ({ ...item, state: "queued" as const })) };
  operations.set(id, started);
  return started;
}
const credits = (available: number) => ({ mode: "credits", creditInfo: { balance: available, reserved: 0, available }, pricing: null });
beforeEach(() => {
  jest.clearAllMocks();
  mockCapabilities = undefined;
  sequence = 0;
  operations = new Map();
  window.matchMedia = jest.fn().mockReturnValue({ matches: true, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() });
  require("../../../../api/thumbnailPackaging").thumbnailPackagingApi.list.mockResolvedValue([]);
  require("../../../../api/ctr").ctrApi.getQuota.mockResolvedValue(credits(100));
  localStorage.clear();
  sessionStorage.clear();
  Object.defineProperty(global, "crypto", { configurable: true, value: { randomUUID: () => `33333333-3333-4333-8333-${String(++keys).padStart(12, "0")}` } });
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  (useStudioStartAvailability as jest.Mock).mockReturnValue({ available: true, message: null });
  project = studioProject();
  project.versions = [
    {
      id: "version-one",
      projectId,
      revisionId: project.currentRevisionId,
      assetId: "asset-one",
      parentVersionId: null,
      operationItemId: null,
      kind: "import",
      instruction: null,
      editing: null,
      validation: null,
      createdAt: "2026-09-26T10:00:00Z",
      asset: {
        id: "asset-one",
        kind: "image",
        purpose: "source_image",
        originalName: "image.png",
        mime: "image/png",
        byteSize: 100,
        width: 1280,
        height: 720,
        sha256: "hash",
        url: "https://example.com/image.png",
        urlExpiresAt: "2099-01-01T00:00:00Z",
      },
    },
  ];
  api.project.mockResolvedValue(project);
  api.exportVersion.mockResolvedValue(
    new Blob(["image"], { type: "image/png" }),
  );
  api.patchProject.mockImplementation(async (_id, _lock, patch) => {
    const nextRevision = patch.briefInput && JSON.stringify(patch.briefInput) !== JSON.stringify(project.currentRevision.briefInput)
      ? { ...project.currentRevision, id: "revision-two", briefInput: patch.briefInput, brief: { ...project.currentRevision.brief, ...patch.briefInput, ...patch.briefInput.overrides, rules: { ...project.currentRevision.brief.rules, ...patch.briefInput.overrides.rules } } }
      : project.currentRevision;
    project = { ...project, ...patch, currentRevision: nextRevision, currentRevisionId: nextRevision.id, lockVersion: project.lockVersion + 1 };
    return project;
  });
  api.quote.mockImplementation(async (input) => quoteOf(input));
  api.start.mockImplementation(async (id) => startOf(id));
  api.operation.mockImplementation(async (id) => operations.get(id) || studioOperation({ id }));
});
afterEach(() => client.clear());
function app(entry: { search?: string; state?: object } = {}) {
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[
          { pathname: `/ai-thumbnails/projects/${projectId}`, ...entry },
        ]}
      >
        <Routes>
          <Route
            path="/ai-thumbnails/projects/:projectId"
            element={<StudioProjectPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}
function open(entry: { search?: string; state?: object } = {}) { return render(app(entry)); }
const storedKey = (id: string) => JSON.parse(localStorage.getItem("thumbnail-studio:start:v1:" + id)!).key;
const trackedKey = `thumbnail-studio:operations:clerk:alice:${projectId}`;
const track = (operation: StudioOperation) => {
  operations.set(operation.id, operation);
  localStorage.setItem(trackedKey, JSON.stringify([operation.id]));
};
const ago = (seconds: number) => new Date(Date.now() - seconds * 1000).toISOString();

/** The page is ready once its project's name can be changed. */
const opened = () => screen.findByRole("button", { name: /^Rename project/ });
/** Tabs answer to the press, not to the release. */
/** The tab that creates reads "Create more" once there is a thumbnail. */
const tab = (name: string) => screen.getByRole("tab", { name: name === "Create" ? /^Create/ : name });
const pick = (name: string) => fireEvent.mouseDown(tab(name), { button: 0 });
const openTab = async (name: "Create" | "Edit" | "Audit") => {
  await opened();
  pick(name);
};
const lookAt = async (name: "Thumbnail" | "All thumbnails" | "Compare" | "See it on YouTube") => {
  await opened();
  fireEvent.click(screen.getAllByRole("radio", { name })[0]);
};
const strip = () => within(screen.getByRole("list", { name: "Versions" }));
const board = () => screen.getByRole("list", { name: "All thumbnails" });
const createButton = (label = "Create 2 thumbnails 30 credits") => screen.getByRole("button", { name: label });
const openMenu = (name: string) => fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
/** The one "Not enough credits" notice of the tools on screen. */
const creditsNotice = () => screen.queryAllByRole("alert").find((alert) => alert.textContent?.startsWith("Not enough credits"));
const chooseEdit = (part: string, words: string) => {
  fireEvent.click(screen.getByRole("radio", { name: part }));
  fireEvent.change(screen.getByRole("textbox", { name: "What should change?" }), { target: { value: words } });
};
const spent = () => { expect(api.quote).not.toHaveBeenCalled(); expect(api.start).not.toHaveBeenCalled(); };

describe("opening a project", () => {
  it("stays readable and downloadable while new work is paused, with creating disabled", async () => {
    (useStudioStartAvailability as jest.Mock).mockReturnValue({ available: false, message: "Starting new work is paused for now. Your work is saved. Try again later." });
    open();
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalledWith("version-one", "png", "original"));
    await waitFor(() => expect(downloadStudioBlob).toHaveBeenCalled());
    await openTab("Create");
    expect(createButton()).toBeDisabled();
    fireEvent.click(createButton());
    expect(screen.getAllByText(/Starting new work is paused for now/).length).toBeGreaterThan(0);
    spent();
  });

  it("opens on the tools for the image when there is one, and on the video when there is none", async () => {
    const view = open();
    await opened();
    expect(screen.getByRole("tab", { name: "Edit" })).toHaveAttribute("aria-selected", "true");
    view.unmount();
    client.clear();
    project = { ...project, versions: [] };
    api.project.mockResolvedValue(project);
    open();
    await opened();
    expect(tab("Create")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Your thumbnails will appear here")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Download" })).toBeNull();
  });

  it("says what comes next: compare, add a logo by hand, then test a second one, each once", async () => {
    const real = window.IntersectionObserver;
    window.IntersectionObserver = class {
      seen: (entries: Array<{ isIntersecting: boolean }>) => void;
      constructor(seen: any) { this.seen = seen; }
      observe() { this.seen([{ isIntersecting: true }]); }
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    const { steps, close } = tips;
    const shown = (words: string) => screen.findByText(words, undefined, { timeout: 3000 });
    try {
      project.versions = [{ ...project.versions[0], id: "newer", createdAt: "2026-09-27T10:00:00Z" }, project.versions[0]];
      project.selectedVersionId = null;
      open({ search: "?version=version-one" });
      expect(await shown(steps.compare)).toBeInTheDocument();
      expect(screen.queryByText(steps.byHand)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: close }));
      expect(await shown(steps.byHand)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: close }));
      expect(screen.queryByText(steps.test)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Download" }));
      expect(await shown(steps.test)).toBeInTheDocument();
      expect(screen.queryByText(steps.compare)).toBeNull();
    } finally { window.IntersectionObserver = real; }
  });

  it("reads the tab, the view and the version from the address", async () => {
    project.versions = [{ ...project.versions[0], id: "newer", createdAt: "2026-09-27T10:00:00Z" }, project.versions[0]];
    open({ search: "?tab=audit&view=youtube&version=version-one" });
    await opened();
    expect(screen.getByRole("tab", { name: "Audit" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("region", { name: "YouTube preview" })).toBeVisible();
    expect(strip().getByRole("button", { name: /2 of 2/ })).toHaveAttribute("aria-current", "true");
  });

  it("shows a Short in the Shorts player, with what YouTube covers when it is asked", async () => {
    project.versions = [{ ...project.versions[0], outputFormat: "portrait" }];
    open({ search: "?view=youtube" });
    await opened();
    expect(screen.queryByRole("radio", { name: "Home page" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Shorts player" })).toBeChecked();
    const covered = () => screen.queryByRole("img", { name: /YouTube covers the top/ });
    expect(covered()).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Show what YouTube covers" }));
    expect(covered()).toBeInTheDocument();
  });

  it("holds the places of a creation in progress before its details are read", async () => {
    const running = "eeeeeeee-0000-4000-8000-000000000001";
    project = { ...project, versions: [], activeOperations: [{ id: running, state: "running", updatedAt: "2026-09-26T10:00:00Z" }], lastGeneration: { operationId: running, revisionId: project.currentRevisionId, conceptCount: 2, quality: "standard", briefInput: project.currentRevision.briefInput } };
    api.project.mockResolvedValue(project);
    api.operation.mockReturnValue(new Promise(() => undefined));
    open();
    await opened();
    expect(within(screen.getByRole("list", { name: "All thumbnails" })).getAllByText("Creating")).toHaveLength(2);
    expect(screen.queryByText("Your thumbnails will appear here")).toBeNull();
    spent();
  });

  it("asks which thumbnail to download when none is open, and tells two of the same minute apart", async () => {
    const [first] = project.versions;
    project.versions = [first, { ...first, id: "version-two", assetId: "asset-two" }];
    project.selectedVersionId = null;
    open({ search: "?view=all" });
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    const choice = within(await screen.findByRole("dialog", { name: "Choose the thumbnail to download" }));
    expect(api.exportVersion).not.toHaveBeenCalled();
    const names = choice.getAllByRole("button").map((button) => within(button).getByRole("img").getAttribute("alt"));
    expect(names).toHaveLength(2);
    expect(names[0]).toMatch(/1 of 2$/);
    expect(names[1]).toMatch(/2 of 2$/);
    fireEvent.click(choice.getAllByRole("button")[1]);
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalledTimes(1));
    expect(["version-one", "version-two"]).toContain(api.exportVersion.mock.calls[0][0]);
    // Nothing was kept in the creator's place.
    expect(api.patchProject).not.toHaveBeenCalled();
  });

  it("puts the free way first on a composition", async () => {
    project.versions = [{ ...project.versions[0], kind: "composition" }];
    open();
    await openTab("Edit");
    expect(screen.getByRole("link", { name: "Move images and text by hand Free" })).toHaveAttribute("href", "/ai-thumbnails/projects/compose?version=version-one");
  });

  it("keeps the words this very image shows, whatever the project asks for now", async () => {
    project.currentRevision.brief = { ...project.currentRevision.brief, text: { mode: "exact", value: "ONLY ONE WAY" } };
    project.versions = [{ ...project.versions[0], headline: "ONE BRIDGE" }];
    open();
    await openTab("Edit");
    expect(screen.getByText(/ONE BRIDGE/)).toBeInTheDocument();
    expect(screen.queryByText(/ONLY ONE WAY/)).toBeNull();
    chooseEdit("Background", "A beach");
    fireEvent.click(screen.getByRole("button", { name: "Apply edit 18 credits" }));
    await waitFor(() => expect(api.quote).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items[0].input).toMatchObject({ headline: "ONE BRIDGE" });
  });

  it("never starts paid work from an old navigation entry", async () => {
    project.versions = [];
    open({ state: { studioEntry: { startGeneration: true, conceptCount: 2, quality: "high", generationCredits: 30 } } });
    await opened();
    spent();
  });

  it("keeps the number chosen on Create, without starting anything", async () => {
    open({ state: { studioEntry: { conceptCount: 3 } } });
    await openTab("Create");
    expect(createButton("Create 3 thumbnails 45 credits")).toBeEnabled();
    spent();
  });

  it("restores the number and the details of the last creation", async () => {
    project.versions = [];
    project.lastGeneration = { operationId: "saved-job", revisionId: "saved-revision", conceptCount: 1, quality: "standard", briefInput: project.currentRevision.briefInput };
    open();
    await opened();
    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("A real video");
    fireEvent.click(createButton("Create 1 thumbnail 15 credits"));
    await waitFor(() => expect(api.quote).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items.map((item) => item.input)).toEqual([{ conceptIndex: 0, conceptCount: 1, quality: "high" }]);
  });

  it.each([["youtube", "YouTube link"], ["image", "Existing thumbnail"]] as const)("opens the %s source of the address without reading anything", async (source, label) => {
    open({ search: `?source=${source}` });
    await opened();
    expect(tab("Create")).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    if (source === "youtube") expect(screen.getByRole("textbox", { name: label })).toBeInTheDocument();
    spent();
  });

  it("works on a hidden project: saved, no way to archive it, and creating starts", async () => {
    project.archived = true;
    open();
    await openTab("Create");
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /archive/i })).toBeNull();
    expect(screen.getByRole("textbox", { name: "Title" })).toBeEnabled();
    fireEvent.click(createButton());
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    // Starting shows it again in the library: the project is read again.
    await waitFor(() => expect(api.project.mock.calls.length).toBeGreaterThan(1));
  });

  it("puts away an old price that never started", async () => {
    const quote = quoteOf({ items: [{ projectId, revisionId: "revision-one", action: "generate", input: { conceptIndex: 0, conceptCount: 1, quality: "high" } }] });
    localStorage.setItem(trackedKey, JSON.stringify([quote.id]));
    open();
    await opened();
    await waitFor(() => expect(localStorage.getItem(trackedKey)).toBeNull());
    expect(screen.queryByText("Creating")).toBeNull();
    expect(api.start).not.toHaveBeenCalled();
  });
});

describe("saving", () => {
  it("says when details wait, are being saved and are saved", async () => {
    open();
    await openTab("Create");
    const title = screen.getByRole("textbox", { name: "Title" });
    fireEvent.change(title, { target: { value: "A sharper video" } });
    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    fireEvent.blur(title);
    await waitFor(() => expect(api.patchProject).toHaveBeenCalled());
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("offers both versions when the project was changed somewhere else", async () => {
    api.patchProject.mockRejectedValueOnce(Object.assign(new Error("Changed"), { code: "PROJECT_CHANGED" }));
    const errors = require("../../../../api/thumbnailStudio");
    const plain = errors.studioError;
    errors.studioError = (e: any) => ({ code: e.code || "ERROR", message: e.message });
    try {
      open();
      await openTab("Create");
      const title = screen.getByRole("textbox", { name: "Title" });
      fireEvent.change(title, { target: { value: "A sharper video" } });
      fireEvent.blur(title);
      expect(await screen.findByText("This project was changed somewhere else.")).toBeVisible();
      expect(screen.getByRole("button", { name: "Keep mine as a copy" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Open the latest" })).toBeEnabled();
      expect(createButton()).toBeDisabled();
    } finally { errors.studioError = plain; }
  });

  it("changes the project's name where it is read, and gives it back with Escape", async () => {
    open();
    fireEvent.click(await opened());
    const name = screen.getByRole("textbox", { name: "Project name" });
    fireEvent.change(name, { target: { value: "Other" } });
    fireEvent.keyDown(name, { key: "Escape" });
    expect(api.patchProject).not.toHaveBeenCalled();
    fireEvent.click(await opened());
    fireEvent.change(screen.getByRole("textbox", { name: "Project name" }), { target: { value: "New name" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Project name" }), { key: "Enter" });
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ name: "New name" })));
    expect(await screen.findByRole("button", { name: "Rename project: New name" })).toBeInTheDocument();
  });
});

describe("creating", () => {
  it("takes one click: price of the button, stored key, start, and every thumbnail holds its place", async () => {
    open();
    await openTab("Create");
    fireEvent.click(createButton());
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledTimes(1);
    expect(api.quote.mock.calls[0][0].items).toEqual([0, 1].map((index) => ({
      projectId, revisionId: "revision-one", action: "generate", input: { conceptIndex: index, conceptCount: 2, quality: "high" },
    })));
    const [id, key] = api.start.mock.calls[0];
    expect(key).toBe(storedKey(id));
    await waitFor(() => expect(within(board()).getAllByText("Waiting to start")).toHaveLength(2));
    expect(within(board()).getAllByRole("listitem")).toHaveLength(3);
    // Its button says so, and cannot start the same work twice.
    const running = await screen.findByRole("button", { name: "Creating 2 thumbnails…" });
    expect(running).toHaveAttribute("aria-disabled", "true");
    expect(running).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText(/price ready|get a new price|confirm and start/i)).toBeNull();
  });

  it("counts a double click once", async () => {
    open();
    await openTab("Create");
    const button = createButton();
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    await screen.findByRole("button", { name: "Creating 2 thumbnails…" });
    expect(api.quote).toHaveBeenCalledTimes(1);
  });

  it("asks once when the price is not the one on the button", async () => {
    api.quote.mockImplementation(async (input) => quoteOf(input, 2));
    open();
    await openTab("Create");
    fireEvent.click(createButton());
    const change = await screen.findByText("The price is now 32 credits.", { ignore: ".sr-only" });
    expect(api.start).not.toHaveBeenCalled();
    fireEvent.click(within(change).getByRole("button"));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledTimes(1);
    expect(api.start.mock.calls[0][0]).toBe((await api.quote.mock.results[0].value).id);
    await waitFor(() => expect(screen.queryByText(/The price is now/, { ignore: ".sr-only" })).toBeNull());
  });

  it("says once that credits are missing, offers to get some, and works again when they arrive", async () => {
    const ctr = require("../../../../api/ctr").ctrApi;
    ctr.getQuota.mockResolvedValue(credits(5));
    open();
    await openTab("Create");
    await waitFor(() => expect(createButton()).toBeDisabled());
    await waitFor(() => expect(creditsNotice()).toBeDefined());
    expect(screen.getAllByRole("alert").filter((alert) => alert.textContent?.startsWith("Not enough credits"))).toHaveLength(1);
    fireEvent.click(within(creditsNotice()!).getByRole("button", { name: "Get credits" }));
    expect(screen.getByText("Credit packs")).toBeInTheDocument();
    ctr.getQuota.mockResolvedValue(credits(50));
    await act(async () => { require("../../../../hooks/useStudioBalance").notifyStudioUsageChanged(); });
    await waitFor(() => expect(createButton()).toBeEnabled());
    await waitFor(() => expect(creditsNotice()).toBeUndefined());
    spent();
  });

  it("explains it the same way when the server refuses for credits", async () => {
    api.start.mockRejectedValue({ response: { status: 402, data: { error: { code: "INSUFFICIENT_CREDITS", message: "You do not have enough available credits." } } } });
    open();
    await openTab("Create");
    fireEvent.click(createButton());
    await waitFor(() => expect(creditsNotice()).toBeDefined());
    expect(within(creditsNotice()!).getByRole("button", { name: "Get credits" })).toBeInTheDocument();
    expect(api.start).toHaveBeenCalledTimes(1);
  });

  it("asks the price and starts once more, inside the same click, when the details changed", async () => {
    api.start
      .mockRejectedValueOnce({ response: { status: 409, data: { error: { code: "BRIEF_CHANGED", message: "The brief changed. Review a new quote." } } } })
      .mockImplementation(async (id) => startOf(id));
    open();
    await openTab("Create");
    fireEvent.click(createButton());
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(2));
    expect(api.quote).toHaveBeenCalledTimes(2);
    expect(api.quote.mock.calls[1][0].items).toEqual(api.quote.mock.calls[0][0].items);
    expect(api.start.mock.calls[1][0]).not.toBe(api.start.mock.calls[0][0]);
    expect(await screen.findByRole("button", { name: "Creating 2 thumbnails…" })).toBeInTheDocument();
    expect(screen.queryByText(/start/i, { selector: "[role=alert]" })).toBeNull();
  });

  it("gives a plain error when the second try is refused too", async () => {
    api.start.mockRejectedValue({ response: { status: 409, data: { error: { code: "QUOTE_EXPIRED", message: "Request a new quote." } } } });
    open();
    await openTab("Create");
    fireEvent.click(createButton());
    expect(await screen.findByText(/Couldn.t start/)).toBeVisible();
    expect(api.start).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/quote|new price|price ready|confirm and start/i)).toBeNull();
  });

  it("asks for all of them with the way of varying chosen just before", async () => {
    open();
    await openTab("Create");
    fireEvent.click(screen.getByRole("button", { name: "Number of thumbnails and ideas" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Same idea, variations" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    fireEvent.click(createButton());
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(project.currentRevision.briefInput.conceptMode).toBe("variations");
    expect(api.quote.mock.calls[0][0].items.map((item) => item.revisionId)).toEqual(["revision-two", "revision-two"]);
  });

  it("creates a failed thumbnail again at its own price, as the same one, and lets it be put away", async () => {
    const failed = studioOperation({ id: "cccccccc-0000-4000-8000-000000000001", state: "partial", startedAt: ago(600), finishedAt: ago(300), capturedCredits: 30, releasedCredits: 15 });
    failed.items = [0, 1, 2].map((index) => ({
      ...failed.items[0],
      id: `thumbnail-${index}`,
      quotedCredits: 15,
      input: { conceptIndex: index, conceptCount: 3, quality: "high" as const },
      state: index === 1 ? "failed" as const : "succeeded" as const,
      retryable: index === 1,
      retryMode: index === 1 ? "identical_item" as const : null,
      errorCode: index === 1 ? "PROVIDER_NOT_REACHED" : null,
    }));
    track(failed);
    open();
    fireEvent.click((await screen.findAllByRole("radio", { name: "All thumbnails" }))[0]);
    expect(await screen.findByText(/The image service couldn’t be reached.*No credits were charged/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retry 15 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0]).toEqual({
      items: [{ projectId, revisionId: "revision-one", action: "generate", input: { conceptIndex: 1, conceptCount: 3, quality: "high" } }],
      retryOfItemId: "thumbnail-1",
    });
    expect(await within(board()).findByText("Waiting to start")).toBeVisible();
    expect(JSON.parse(localStorage.getItem(trackedKey)!)).toContain(failed.id);
    fireEvent.click(within(board()).getAllByRole("button", { name: "Dismiss" })[0]);
    await waitFor(() => expect(JSON.parse(localStorage.getItem(trackedKey)!)).not.toContain(failed.id));
  });
});

describe("the thumbnails", () => {
  it("keeps a version without auditing or creating anything", async () => {
    open();
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Keep this version" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ selectedVersionId: "version-one" })));
    expect(await screen.findByRole("button", { name: "Kept" })).toBeDisabled();
    spent();
  });

  it("opens on the kept version, also when it is older than the first page", async () => {
    project.selectedVersion = { ...project.versions[0], id: "older-kept", createdAt: "2026-09-25T10:00:00Z" };
    project.selectedVersionId = "older-kept";
    open();
    await opened();
    expect(screen.getByRole("button", { name: "Kept" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalledWith("older-kept", "png", "original"));
  });

  it("can be kept and downloaded when the image cannot be shown", async () => {
    project.versions[0].asset = null;
    api.asset.mockRejectedValue(new Error("Preview unavailable"));
    open();
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalledWith("version-one", "png", "original"));
    fireEvent.click(screen.getByRole("button", { name: "Keep this version" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ selectedVersionId: "version-one" })));
  });

  it("keeps a version's name and mark when a newer edit arrives", async () => {
    const original = { ...project.versions[0], id: "12345678-aaaa-4444-8888-111111111111" };
    project = { ...project, selectedVersionId: original.id, versions: [original] };
    api.project.mockResolvedValue(project);
    open();
    const name = (await screen.findAllByRole("img", { name: /^Imported/ }))[0].getAttribute("alt")!;
    project = { ...project, versions: [{ ...original, id: "abcdef01-bbbb-4444-8888-222222222222", parentVersionId: original.id, kind: "edit", instruction: "Reverse the arrow", createdAt: "2026-10-22T09:00:00Z" }, original] };
    api.project.mockResolvedValue(project);
    await act(async () => { await client.invalidateQueries({ queryKey: ["thumbnail-studio", "clerk:alice", "project", projectId] }); });
    expect(await screen.findByRole("button", { name: `${name}, 2 of 2. Kept` })).toBeInTheDocument();
    expect(strip().getByRole("button", { name: /^Edit, .*, 1 of 2$/ })).toBeInTheDocument();
  });

  it.each<"edit" | "overlay">(["edit", "overlay"])("shows an %s over the image it came from, and keeps either", async (kind) => {
    const original = project.versions[0];
    project.versions = [
      { ...original, id: "edited", kind, parentVersionId: original.id, createdAt: "2026-09-27T10:00:00Z" },
      { ...original, id: "unrelated" },
      original,
    ];
    open();
    await lookAt("Compare");
    const slider = screen.getByRole("slider", { name: "Move to compare before and after" });
    fireEvent.change(slider, { target: { value: "80" } });
    expect(slider).toHaveValue("80");
    fireEvent.click(screen.getByRole("button", { name: "Keep the original" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ selectedVersionId: original.id })));
    await waitFor(() => expect(screen.getByRole("button", { name: "Keep the new version" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Keep the new version" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, 2, expect.objectContaining({ selectedVersionId: "edited" })));
    spent();
  });

  it("puts thumbnails of the same shape side by side, at the size of a phone too", async () => {
    const first = { ...project.versions[0], kind: "generation" as const, outputFormat: "landscape" as const };
    project.versions = [first, { ...first, id: "short", outputFormat: "portrait" }, { ...first, id: "second" }];
    open();
    await lookAt("Compare");
    expect(screen.getAllByRole("button", { name: /^Open Thumbnail/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: "Phone size" }));
    expect(screen.getAllByRole("button", { name: /^Open Thumbnail/ })).toHaveLength(2);
    expect(strip().getByRole("button", { name: /2 of 3/ })).toBeDisabled();
    spent();
    expect(api.patchProject).not.toHaveBeenCalled();
  });

  it("shows the thumbnail on YouTube with the real title and channel, at no cost", async () => {
    project.currentRevision.profileSnapshot = { id: "profile", version: 1, name: "Camera club", settings: defaultStudioSettings() };
    open();
    await lookAt("See it on YouTube");
    const preview = within(screen.getByRole("region", { name: "YouTube preview" }));
    expect(preview.getByText("A real video")).toBeVisible();
    expect(preview.getByText("Camera club")).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "Phone feed" }));
    expect(preview.getAllByRole("img", { name: "Thumbnail for A real video" })).toHaveLength(1);
    spent();
    expect(api.patchProject).not.toHaveBeenCalled();
  });

  it("moves between versions and views with the keyboard, but not while typing", async () => {
    project.versions = [{ ...project.versions[0], id: "newer", createdAt: "2026-09-27T10:00:00Z" }, project.versions[0]];
    project.selectedVersionId = "newer";
    open();
    await opened();
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(strip().getByRole("button", { name: /2 of 2/ })).toHaveAttribute("aria-current", "true");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "What should change?" }), { key: "ArrowLeft" });
    expect(strip().getByRole("button", { name: /2 of 2/ })).toHaveAttribute("aria-current", "true");
    fireEvent.keyDown(document.body, { key: "y" });
    expect(screen.getByRole("region", { name: "YouTube preview" })).toBeVisible();
  });
});

describe("editing", () => {
  it("takes one click, says what the project protects, and follows the edit on its image", async () => {
    project.currentRevision.brief = { ...project.currentRevision.brief, text: { mode: "exact", value: "BEST CAMERA?" }, logoAssetId: "logo-1", rules: { faces: "forbid", logos: "allow", prices: "forbid", additional: ["Keep the red strap"] } };
    project.versions = [{ ...project.versions[0], headline: "BEST CAMERA?" }];
    open();
    await opened();
    chooseEdit("Background", "Use a dark blue background");
    expect(screen.getByText("Keeps the text “BEST CAMERA?” and your logo. No faces and prices. Keep the red strap.")).toBeVisible();
    expect(api.quote).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply edit 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "edit", revisionId: "revision-one", input: expect.objectContaining({ sourceVersionId: "version-one", instruction: expect.stringContaining("dark blue") }) })] });
    expect(require("../../../../api/thumbnail").thumbnailApi.editThumbnail).not.toHaveBeenCalled();
    expect(await screen.findByText("Use a dark blue background")).toBeVisible();
    expect(screen.getByText("Editing")).toBeVisible();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "What should change?" })).toHaveValue(""));
  });

  it("saves new words in the details before asking the price", async () => {
    open();
    await opened();
    fireEvent.change(screen.getByRole("textbox", { name: "Text on the thumbnail" }), { target: { value: "EXACT NEW WORDS" } });
    fireEvent.click(screen.getByRole("button", { name: "Update text 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "edit", revisionId: "revision-two", input: expect.objectContaining({ sourceVersionId: "version-one" }) })] });
    expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ briefInput: expect.objectContaining({ overrides: expect.objectContaining({ text: { mode: "exact", value: "EXACT NEW WORDS" } }) }) }));
    expect(api.patchProject.mock.invocationCallOrder[0]).toBeLessThan(api.quote.mock.invocationCallOrder[0]);
    expect(await screen.findByText("New text: “EXACT NEW WORDS”")).toBeVisible();
  });

  it("changes text drawn over a clean image for free", async () => {
    project.versions[0].editing = { baseThumbnailId: 7, baseImageUrl: "clean-base", textPlan: { headline: "Old words", zone: "bottom" }, textStyle: { font: "DejaVu Sans", color: "#FFFFFF", fontScale: 1, stroke: true } };
    open();
    await opened();
    fireEvent.change(screen.getByRole("textbox", { name: "Text on the thumbnail" }), { target: { value: "New words" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply text" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "overlay", input: { sourceVersionId: "version-one", text: "New words" } })] });
  });

  it("does not lose a typed change when the tab changes", async () => {
    open();
    await opened();
    fireEvent.change(screen.getByRole("textbox", { name: "What should change?" }), { target: { value: "Brighter face" } });
    pick("Audit");
    expect(screen.getByRole("button", { name: "Audit this version 2 credits" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Download" })).toBeEnabled();
    pick("Edit");
    expect(screen.getByRole("textbox", { name: "What should change?" })).toHaveValue("Brighter face");
  });

  it("sends what must stay the same", async () => {
    open();
    await opened();
    chooseEdit("Background", "Use a dark blue background");
    expect(screen.getByRole("checkbox", { name: "Background" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Product" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Text" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply edit 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items[0].input).toMatchObject({ sourceVersionId: "version-one", preserve: ["headline", "product"] });
  });

  it("keeps a running edit in the strip, with the way back to its image", async () => {
    project.versions = [{ ...project.versions[0], id: "newer", createdAt: "2026-09-27T10:00:00Z" }, project.versions[0]];
    project.selectedVersionId = "version-one";
    open();
    await opened();
    chooseEdit("Background", "Use a dark blue background");
    fireEvent.click(screen.getByRole("button", { name: "Apply edit 18 credits" }));
    expect(await screen.findByText("Editing")).toBeVisible();
    fireEvent.click(strip().getByRole("button", { name: /1 of 2/ }));
    expect(screen.queryByText("Use a dark blue background")).toBeNull();
    fireEvent.click(strip().getByRole("button", { name: "Show progress" }));
    expect(await screen.findByText("Use a dark blue background")).toBeVisible();
    expect(api.start).toHaveBeenCalledTimes(1);
  });

  it("shows what an edit started in another tab asked for", async () => {
    track(studioOperation({ id: "dddddddd-0000-4000-8000-000000000099", state: "running", startedAt: ago(20), items: [{ ...studioOperation().items[0], id: "edit-item", action: "edit", state: "queued", input: { sourceVersionId: "version-one", instruction: "Make the sky orange" } }] }));
    open();
    expect(await screen.findByText("Make the sky orange")).toBeVisible();
  });
});

describe("checks of the image", () => {
  const warning = (checks: any[], status = "checked") => ({ schemaVersion: 1 as const, status: status as "checked", validatorVersion: "test", observedText: [], checks });

  it("saves the answer to a warning while new work is paused, and finds it again", async () => {
    project.versions[0].validation = warning([{ code: "forbidden_logo", status: "warning", explanation: "A logo may be visible." }]);
    project.versions[0].validationFeedback = [];
    let finish!: () => void;
    api.saveValidationFeedback.mockImplementationOnce(async (versionId, input) => {
      await new Promise<void>((resolve) => { finish = resolve; });
      project.versions[0].validationFeedback = [{ ...input, createdAt: "2026-09-26T12:00:00Z", updatedAt: "2026-09-26T12:00:00Z" }];
      return { versionId, validationFeedback: project.versions[0].validationFeedback };
    });
    const view = open();
    await opened();
    expect(screen.getByText("A logo may be visible.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    await waitFor(() => expect(api.saveValidationFeedback).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Keep this version" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalled());
    await act(async () => finish());
    await waitFor(() => expect(screen.getByRole("button", { name: "No" })).toHaveAttribute("aria-pressed", "true"));
    view.unmount();
    client.clear();
    open();
    await waitFor(() => expect(screen.getByRole("button", { name: "No" })).toHaveAttribute("aria-pressed", "true"));
    spent();
  });

  it("says nothing when the automatic check is off, and one line when it could not read the image", async () => {
    project.versions[0].validation = warning([], "unavailable");
    mockCapabilities = { validation: false };
    const view = open();
    await opened();
    expect(screen.queryByText(/automatic check/i)).toBeNull();
    view.unmount();
    client.clear();
    mockCapabilities = { validation: true };
    open();
    expect(await screen.findByText("The automatic check couldn’t read this image.")).toBeVisible();
  });

  it("always shows what an edit was asked to keep", async () => {
    mockCapabilities = { validation: false };
    project.versions.unshift({ ...project.versions[0], id: "edit-one", kind: "edit", parentVersionId: "version-one", createdAt: "2026-09-27T10:00:00Z", validation: warning([{ code: "preserve_style", status: "unknown", explanation: "Check the palette against the original." }], "unavailable") });
    open();
    expect(await screen.findByText("Check the palette against the original.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "No" })).toBeNull();
  });
});

describe("audits and suggestions", () => {
  it("audits for 2 credits, or 3 with audience opinions", async () => {
    open();
    await openTab("Audit");
    expect(screen.getByRole("button", { name: "Audit this version 2 credits" })).toBeEnabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Include audience opinions" }));
    fireEvent.click(screen.getByRole("button", { name: "Audit this version 3 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "audit", input: { sourceVersionId: "version-one", includePersonas: true } })] });
    expect(await screen.findByText("Auditing…")).toBeVisible();
  });

  it("suggests titles for free", async () => {
    open();
    await openTab("Create");
    fireEvent.click(screen.getByRole("button", { name: "Suggest titles" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "suggest_titles" })] });
  });

  it("uses a suggested title in one click, and saves it", async () => {
    const ready = studioOperation({ id: "dddddddd-0000-4000-8000-000000000077", state: "succeeded", startedAt: ago(120), finishedAt: ago(60) });
    ready.items = [{ ...ready.items[0], action: "suggest_titles", state: "succeeded", artifact: { kind: "title_suggestions", titles: [{ title: "A sharper title", explanation: "Shorter" }] } }];
    track(ready);
    open();
    await openTab("Create");
    fireEvent.click(await screen.findByRole("button", { name: "A sharper title" }));
    expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("A sharper title");
    expect(screen.getByRole("button", { name: "A sharper title" })).toHaveAttribute("aria-pressed", "true");
  });

  it("never presents an answer without titles as a success, and asks again in one click", async () => {
    const empty = studioOperation({ id: "dddddddd-0000-4000-8000-000000000079", state: "succeeded", startedAt: ago(120), finishedAt: ago(60) });
    empty.items = [{ ...empty.items[0], action: "suggest_titles", state: "succeeded", artifact: { kind: "title_suggestions", titles: [] } }];
    track(empty);
    open();
    await openTab("Create");
    const notice = (await screen.findByText("The AI gave no usable title. Try again.")).closest<HTMLElement>("[role=alert]")!;
    expect(screen.queryByRole("region", { name: "Suggested titles" })).toBeNull();
    fireEvent.click(within(notice).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "suggest_titles" })] }));
  });

  it("stops waiting for titles that take too long", async () => {
    const lost = studioOperation({ id: "dddddddd-0000-4000-8000-000000000080", state: "running", startedAt: ago(125) });
    lost.items = [{ ...lost.items[0], action: "suggest_titles", state: "dispatching" }];
    track(lost);
    open();
    await openTab("Create");
    expect(await screen.findByText("It’s taking too long. Try again.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Suggest titles" })).toBeEnabled();
  });

  it("opens suggested details in a sheet, and gives the focus back when it closes", async () => {
    const ready = studioOperation({ id: "dddddddd-0000-4000-8000-000000000078", state: "succeeded", startedAt: ago(120), finishedAt: ago(60) });
    ready.items = [{ ...ready.items[0], action: "prepare_brief", state: "succeeded", artifact: { kind: "brief_proposal", language: "fr", briefInput: { ...project.currentRevision.briefInput, videoTitle: "From the script" }, sourceAvailability: { contentsRead: ["script"], limitations: [] } } as any }];
    track(ready);
    open();
    await openTab("Create");
    const review = await screen.findByRole("button", { name: "Review" });
    review.focus();
    fireEvent.click(review);
    const sheet = await screen.findByRole("dialog", { name: "Suggested details" });
    expect(sheet).toContainElement(document.activeElement as HTMLElement);
    expect(within(sheet).getByRole("textbox", { name: "Title" })).toHaveValue("From the script");
    expect(within(sheet).getByText("Written from the script.")).toBeVisible();
    expect(within(sheet).getByText("Language: Français")).toBeVisible();
    fireEvent.click(within(sheet).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.patchProject).not.toHaveBeenCalled();
  });
});

describe("the fixes of an audit", () => {
  const finding = (id: string, extra: object = {}) => ({
    id, category: "readability" as const, severity: "must_fix" as const, observation: "Text is small", creatorImpact: "Hard to read",
    proposedChange: `Fix ${id}`, preserve: [], evidence: "visible" as const, editable: true, ...extra,
  });
  const audit = (id: string, extra: object = {}): StudioAudit => ({
    id, projectId, revisionId: "revision-one", versionId: "version-one", operationItemId: "item", createdAt: ago(3600),
    result: {
      schemaVersion: 1, versionId: "version-one", revisionId: "revision-one", strengths: ["Clear subject"], limitations: ["Looks at the image only"],
      findings: [finding("one", { preserve: ["the subject"] }), finding("two", { severity: "consider" }), finding("three", { editable: false })],
    }, ...extra,
  } as StudioAudit);

  it("starts with the important ones ticked, and applies exactly what is ticked in one click", async () => {
    project.audits = [audit("audit-one")];
    open();
    await openTab("Audit");
    expect(screen.getByRole("checkbox", { name: "Fix one" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Fix two" })).not.toBeChecked();
    expect(screen.queryByRole("checkbox", { name: "Fix three" })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fix two" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply 2 fixes 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items[0]).toMatchObject({
      action: "edit", input: { sourceVersionId: "version-one", instruction: "Fix one Preserve: the subject.\nFix two", selectedFindingIds: ["one", "two"] },
    });
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Fix one" })).not.toBeChecked());
    // While they are being made, the same fixes cannot be bought again.
    expect(screen.getByRole("button", { name: "Editing…" })).toHaveAttribute("aria-disabled", "true");
  });

  it("cannot be applied once the details changed, and says to audit again", async () => {
    project.audits = [audit("audit-one", { revisionId: "older" })];
    open();
    await openTab("Audit");
    expect(screen.getByText("This audit is about older details. Audit again to apply its fixes.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Apply 1 fix 18 credits" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Audit again 2 credits" })).toBeEnabled();
  });

  it("keeps earlier audits within reach, without the ones of other versions", async () => {
    project.audits = [audit("new"), audit("elsewhere", { versionId: "other" }), audit("old", { createdAt: ago(3 * 86400), result: { ...audit("old").result, findings: [] } })];
    project.auditsNextCursor = "more";
    api.audits.mockResolvedValue({ items: [], nextCursor: null });
    open();
    await openTab("Audit");
    fireEvent.click(screen.getByRole("combobox", { name: "Audit shown" }));
    expect(screen.getAllByRole("option")).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("option")[1]);
    expect(await screen.findByText("Nothing to fix. This thumbnail is ready.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Show earlier audits" }));
    await waitFor(() => expect(api.audits).toHaveBeenCalledWith(projectId, "more"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Show earlier audits" })).toBeNull());
    spent();
  });
});

describe("starting from what exists", () => {
  const openSource = async () => { open({ search: "?source=youtube" }); await opened(); };
  const script = (size: number) => {
    const file = new File(["x"], "talk.srt", { type: "text/plain" });
    Object.defineProperty(file, "size", { value: size });
    return file;
  };

  it("asks for a shorter script when it is too large, before and after sending it", async () => {
    await openSource();
    const field = screen.getByLabelText("Script or subtitles");
    fireEvent.change(field, { target: { files: [script(1024 * 1024 + 1)] } });
    expect(await screen.findByText("This script is over 1 MB. Paste an excerpt instead.")).toBeVisible();
    expect(api.upload).not.toHaveBeenCalled();
    api.upload.mockRejectedValueOnce({ response: { status: 413, data: { error: { code: "FILE_TOO_LARGE", message: "Provide an excerpt" } } } });
    fireEvent.change(field, { target: { files: [script(200)] } });
    expect(await screen.findByText("This script is over 100,000 characters. Paste an excerpt instead.")).toBeVisible();
    spent();
  });

  it("asks for details from a script, for free", async () => {
    api.upload.mockResolvedValue({ id: "script-one" } as any);
    await openSource();
    fireEvent.change(screen.getByLabelText("Script or subtitles"), { target: { files: [script(200)] } });
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.patchProject).toHaveBeenCalledWith(projectId, 1, expect.objectContaining({ sourceAssets: { scriptAssetId: "script-one" } }));
    expect(api.quote).toHaveBeenCalledWith({ items: [expect.objectContaining({ action: "prepare_brief", input: { scriptAssetIds: ["script-one"] } })] });
  });

  it("adds an existing thumbnail as a version, and leaves written details alone", async () => {
    api.upload.mockResolvedValue({ id: "image-one" } as any);
    await openSource();
    fireEvent.change(screen.getByLabelText("Existing thumbnail"), { target: { files: [new File(["x"], "old.png", { type: "image/png" })] } });
    await waitFor(() => expect(api.importVersion).toHaveBeenCalledWith(projectId, 2, "image-one"));
    spent();
  });

  it("reads a video, and lets its details be changed before they replace the written ones", async () => {
    api.youtubeSource.mockResolvedValue({ id: "reading", artifact: { kind: "youtube_source", metadata: { videoId: "dQw4w9WgXcQ", title: "The video", description: "Its description" }, sourceAvailability: { contentsRead: ["title"], limitations: [] } } } as any);
    await openSource();
    fireEvent.change(screen.getByRole("textbox", { name: "YouTube link" }), { target: { value: "https://youtu.be/dQw4w9WgXcQ" } });
    fireEvent.click(screen.getByRole("button", { name: "Use this video" }));
    const sheet = within(await screen.findByRole("dialog", { name: "From your video" }));
    expect(api.patchProject).not.toHaveBeenCalledWith(projectId, expect.anything(), expect.objectContaining({ sourceProposalOperationId: "reading" }));
    fireEvent.change(sheet.getByRole("textbox", { name: "Title" }), { target: { value: "My version" } });
    fireEvent.click(sheet.getByRole("button", { name: "Use these details" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenLastCalledWith(projectId, expect.anything(), expect.objectContaining({
      sourceProposalOperationId: "reading", briefInput: expect.objectContaining({ videoTitle: "My version", summary: "Its description" }),
    })));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    spent();
  });
});

describe("downloading", () => {
  const chooseJpeg = () => {
    fireEvent.click(screen.getByRole("button", { name: "File options" }));
    fireEvent.click(screen.getByRole("radio", { name: "JPEG" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  };

  it("gives the chosen file for free", async () => {
    open();
    await opened();
    chooseJpeg();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => expect(api.exportVersion).toHaveBeenCalledWith("version-one", "jpeg", "original"));
    expect(await screen.findByRole("button", { name: "Downloaded" })).toBeInTheDocument();
    spent();
  });

  it("says that it failed, and never that it worked", async () => {
    api.exportVersion.mockRejectedValueOnce(new Error("Export unavailable"));
    open();
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(await screen.findByText(/Could not download this image/)).toBeVisible();
    expect(downloadStudioBlob).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Downloaded" })).toBeNull();
  });

  it("passes on the server's advice, and offers the file that works", async () => {
    const { StudioRequestError } = require("../../../../api/studioErrors");
    api.exportVersion.mockRejectedValueOnce(new StudioRequestError("EXPORT_TOO_LARGE", "This PNG exceeds 2 MiB. Export the original PNG or choose JPEG."));
    open();
    await opened();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(await screen.findByText("This PNG exceeds 2 MiB. Export the original PNG or choose JPEG.")).toBeVisible();
  });

  it("saves the look of a thumbnail as a channel style, without starting work", async () => {
    project.currentRevision.brief.language = "fr";
    open();
    await opened();
    openMenu("More actions");
    fireEvent.click(await screen.findByRole("menuitem", { name: "Save as a channel style" }));
    const sheet = within(await screen.findByRole("dialog", { name: "Channel styles" }));
    fireEvent.change(await sheet.findByRole("textbox", { name: "Name" }), { target: { value: "Baking" } });
    expect(api.createProfile).not.toHaveBeenCalled();
    fireEvent.click(sheet.getByRole("button", { name: "Save channel style" }));
    await waitFor(() => expect(api.createProfile).toHaveBeenCalledWith(expect.objectContaining({
      name: "Baking", settings: expect.objectContaining({ language: "fr", styleAssetId: "asset-one" }),
    })));
    spent();
  });
});

describe("after a refusal", () => {
  /** A creator who comes back later: nothing stored in the browser, no thumbnail, no running work. */
  function refuse(errorCode: string) {
    const subject = project.versions[0].asset!;
    api.asset.mockResolvedValue(subject);
    const original = {
      ...project.currentRevision.briefInput, videoTitle: "A funny reaction to a surprise dinner",
      visualDirection: "Original composition", subjectAssetIds: [subject.id],
      overrides: { text: { mode: "exact" as const, value: "COMEDY!" } },
    };
    project.versions = [];
    project.currentRevision.briefInput = original;
    project.currentRevision.profileSnapshot = { id: "profile", version: 1, name: "Sports", settings: { ...defaultStudioSettings(), logoAssetId: "logo", faceAssetId: "profile-face" } };
    const failed = studioOperation({ state: "failed", startedAt: "2026-09-11T08:03:00Z", finishedAt: "2026-09-11T08:04:00Z", releasedCredits: 30 });
    failed.items = [0, 1].map((index) => ({ ...failed.items[0], id: "failed-" + index, state: "failed" as const, errorCode, quotedCredits: 15 }));
    operations.set(failed.id, failed);
    project.lastGeneration = { operationId: failed.id, revisionId: project.currentRevisionId, conceptCount: 2, quality: "high", briefInput: original };
    return original;
  }

  it.each([
    ["GENERATION_DECLINED", "The safety check refused this request."],
    ["PROVIDER_REJECTED", "The image service couldn’t use this request."],
  ])("proposes another idea after %s, and sends nothing until Create is clicked", async (code, message) => {
    const original = refuse(code);
    open();
    expect(await screen.findByText(message)).toBeVisible();
    const change = () => fireEvent.click(screen.getByRole("button", { name: "Change the idea" }));
    change();
    const sheet = () => within(screen.getByRole("dialog", { name: "Try another idea" }));
    const use = () => sheet().getByRole("button", { name: "Use this idea" });
    expect(use()).toBeDisabled();
    fireEvent.click(sheet().getByRole("radio", { name: "Keep them" }));
    expect(use()).toBeEnabled();
    fireEvent.click(sheet().getByRole("button", { name: "Cancel" }));
    expect(api.patchProject).not.toHaveBeenCalled();

    change();
    fireEvent.click(sheet().getByRole("radio", { name: "Leave them out" }));
    fireEvent.click(sheet().getByRole("radio", { name: "Two reactions" }));
    const scene = () => sheet().getByRole("textbox", { name: "What the image shows" });
    fireEvent.change(scene(), { target: { value: "Two fictional friends at dinner" } });
    fireEvent.click(sheet().getByRole("radio", { name: "One focus" }));
    expect(scene()).not.toHaveValue("Two fictional friends at dinner");
    fireEvent.click(sheet().getByRole("radio", { name: "Two reactions" }));
    expect(scene()).toHaveValue("Two fictional friends at dinner");
    fireEvent.click(use());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText(message)).toBeNull();
    spent();

    await waitFor(() => expect(createButton()).toBeEnabled());
    fireEvent.click(createButton());
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].retryOfItemId).toBeUndefined();
    expect(api.quote.mock.calls[0][0].items[0].revisionId).toBe("revision-two");
    expect(project.currentRevision.briefInput).toMatchObject({
      videoTitle: original.videoTitle, visualDirection: "Two fictional friends at dinner", subjectAssetIds: [],
      overrides: { logoAssetId: null, styleAssetId: null, faceAssetId: null, text: original.overrides.text },
    });
    expect(project.currentRevision.profileSnapshot?.settings.logoAssetId).toBe("logo");
  });

  it("does not call newer details refused", async () => {
    refuse("GENERATION_DECLINED");
    project.currentRevisionId = "revision-two";
    project.currentRevision.id = "revision-two";
    project.lastGeneration!.revisionId = "revision-one";
    open();
    await opened();
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(screen.queryByRole("button", { name: "Change the idea" })).toBeNull();
    expect(api.start).not.toHaveBeenCalled();
  });
});

describe("nothing is lost or bought twice by accident", () => {
  const reading = { id: "reading", artifact: { kind: "youtube_source", metadata: { videoId: "dQw4w9WgXcQ", title: "The video", description: "Its description" }, sourceAvailability: { contentsRead: ["title"], limitations: [] } } };
  const readVideo = async () => {
    let answer: () => void = () => undefined;
    api.youtubeSource.mockReturnValue(new Promise((resolve) => { answer = () => resolve(reading as any); }));
    project.currentRevision = { ...project.currentRevision, briefInput: { ...project.currentRevision.briefInput, videoTitle: "", summary: "" } };
    api.project.mockResolvedValue(project);
    open({ search: "?source=youtube" });
    await opened();
    fireEvent.change(screen.getByRole("textbox", { name: "YouTube link" }), { target: { value: "https://youtu.be/dQw4w9WgXcQ" } });
    fireEvent.click(screen.getByRole("button", { name: "Use this video" }));
    await waitFor(() => expect(api.youtubeSource).toHaveBeenCalled());
    return async () => { await act(async () => { answer(); }); };
  };

  it("keeps a title typed while the video is read, and asks before replacing it", async () => {
    const finish = await readVideo();
    fireEvent.change(screen.getByRole("textbox", { name: "Title" }), { target: { value: "My own title" } });
    await finish();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(api.patchProject.mock.calls.every(([, , patch]) => !(patch as any).sourceProposalOperationId)).toBe(true);
    expect(screen.getAllByRole("textbox", { name: "Title", hidden: true })[0]).toHaveValue("My own title");
  });

  it("fills empty details with the video as before", async () => {
    const finish = await readVideo();
    await finish();
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(projectId, expect.anything(), expect.objectContaining({ sourceProposalOperationId: "reading" })));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not offer the same fixes again while they are being made, nor after coming back", async () => {
    project.audits = [{
      id: "audit-one", projectId, revisionId: "revision-one", versionId: "version-one", operationItemId: "item", createdAt: ago(3600),
      result: {
        schemaVersion: 1, versionId: "version-one", revisionId: "revision-one", strengths: [], limitations: [],
        findings: [{ id: "one", category: "readability", severity: "must_fix", observation: "Text is small", creatorImpact: "Hard to read", proposedChange: "Fix one", preserve: [], evidence: "visible", editable: true }],
      },
    } as any];
    api.project.mockResolvedValue(project);
    const first = open();
    await openTab("Audit");
    fireEvent.click(screen.getByRole("button", { name: "Apply 1 fix 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    first.unmount();
    client.clear();
    open({ search: "?tab=audit" });
    await opened();
    // From the first paint, before the running edit has been read again.
    expect(await screen.findByRole("checkbox", { name: "Fix one" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Fix one" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Apply 1 fix 18 credits" })).not.toBeInTheDocument();
    expect(api.start).toHaveBeenCalledTimes(1);
  });

  it("never starts an edit from the keyboard while its button is off", async () => {
    open();
    await opened();
    chooseEdit("Background", "Blue background");
    fireEvent.click(screen.getByRole("button", { name: "Apply edit 18 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    const box = screen.getByRole("textbox", { name: "What should change?" });
    fireEvent.change(box, { target: { value: "Red background" } });
    fireEvent.keyDown(box, { key: "Enter", metaKey: true });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    expect(api.start).toHaveBeenCalledTimes(1);
  });
});

describe("ideas before paying", () => {
  const idea = (angle: string, scene: string) => ({ angle, scene, why: "Shows the wear at once.", headline: "", title: "", look: "Flat yellow light." });
  const found = (id: string, ideas: ReturnType<typeof idea>[]) => studioOperation({
    id, state: "succeeded", quotedCredits: 0, startedAt: ago(60), finishedAt: ago(40),
    items: [{ ...studioOperation().items[0], id: `${id}-item`, action: "suggest_ideas", input: { avoid: [] }, state: "succeeded", quotedCredits: 0, artifact: { kind: "idea_suggestions", ideas } as never }],
  });
  const first = "eeeeeeee-0000-4000-8000-000000000001";
  const three = [idea("extreme_detail", "A worn key."), idea("split_duel", "Two keyboards."), idea("route_map", "A map of a desk.")];
  const box = (name: string) => screen.getByRole("checkbox", { name });
  const read = () => screen.findByRole("checkbox", { name: "Extreme close-up" });

  it("creates only the ideas chosen, as they were rewritten, at the price on the button", async () => {
    track(found(first, three));
    open({ search: "?view=ideas" });
    expect(await read()).toBeChecked();
    expect(box("Map or route")).not.toBeChecked();
    spent();

    fireEvent.click(box("Two sides"));
    const card = box("Extreme close-up").closest("li")!;
    expect(within(card).queryByLabelText("Text")).toBeNull();
    fireEvent.click(within(card).getByRole("button", { name: "Rewrite" }));
    fireEvent.change(within(card).getByLabelText("Text"), { target: { value: "6 MONTHS" } });
    fireEvent.change(within(card).getByLabelText("Title"), { target: { value: "I typed on it for 6 months" } });
    fireEvent.click(screen.getByRole("button", { name: "Create 1 thumbnail 15 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    const { items } = api.quote.mock.calls[0][0];
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ action: "generate", input: { conceptCount: 1, idea: { angle: "extreme_detail", scene: "A worn key.", headline: "6 MONTHS", title: "I typed on it for 6 months" } } });
  });

  it("asks for more ideas for free, away from the ones already there", async () => {
    track(found(first, three));
    open({ search: "?view=ideas" });
    await read();
    fireEvent.click(screen.getByRole("button", { name: /^More ideas/ }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items).toMatchObject([{ action: "suggest_ideas", input: { avoid: ["extreme_detail", "split_duel", "route_map"] } }]);
  });

  it("keeps the choices after a reload, and says when the ideas are for other details", async () => {
    track(found(first, three));
    const page = open({ search: "?view=ideas" });
    await read();
    fireEvent.click(box("Map or route"));
    page.unmount();
    client.clear();
    api.project.mockResolvedValue({ ...project, currentRevisionId: "revision-two", currentRevision: { ...project.currentRevision, id: "revision-two" } });
    open({ search: "?view=ideas" });
    await read();
    expect(box("Map or route")).toBeChecked();
    expect(screen.getByText("You changed the video details. These ideas were made before that.")).toBeInTheDocument();
    // One button for it, not two.
    expect(screen.getAllByRole("button", { name: /^New ideas/ })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /^More ideas/ })).toBeNull();
  });

  it("shows the video details beside the ideas only when asked for", async () => {
    track(found(first, three));
    open({ search: "?view=ideas" });
    await read();
    expect(screen.queryByRole("heading", { name: "Video details" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Change video details" }));
    expect(screen.getByRole("heading", { name: "Video details" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("heading", { name: "Video details" })).toBeNull();
  });

  it("asks once for ideas when Create sent the person here for them", async () => {
    open({ search: "?view=ideas", state: { studioEntry: { ideas: true } } });
    await opened();
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items[0].action).toBe("suggest_ideas");
  });
});

describe("the title of a thumbnail", () => {
  const field = () => screen.getByRole("textbox", { name: /^Title to test/ });
  it("saves on Enter and gives the saved one back on Escape", async () => {
    api.setVersionTitle.mockImplementation(async (_id, title) => ({ ...project.versions[0], title }));
    open();
    await opened();
    fireEvent.change(field(), { target: { value: "Not this" } });
    fireEvent.focus(field());
    fireEvent.keyDown(field(), { key: "Escape" });
    fireEvent.blur(field());
    expect(api.setVersionTitle).not.toHaveBeenCalled();
    field().focus();
    fireEvent.change(field(), { target: { value: "Which one would you click?" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    await waitFor(() => expect(api.setVersionTitle).toHaveBeenCalledWith("version-one", "Which one would you click?"));
  });
});
