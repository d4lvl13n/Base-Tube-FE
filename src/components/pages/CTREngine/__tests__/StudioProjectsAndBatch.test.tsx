import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StudioProjectsPage from "../StudioProjectsPage";
import StudioBatchReview from "../StudioBatchReview";
import { downloadStudioBlob, thumbnailStudioApi } from "../../../../api/thumbnailStudio";
import { studioOperation, studioProject } from "../../../../tests/fixtures/studio";
import type { StudioOperation, StudioProject } from "../../../../types/thumbnailStudio";
jest.mock("../../../../api/ctr", () => ({ ctrApi: { getQuota: jest.fn() } }));
jest.mock("../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../../../../hooks/useCTREngine", () => ({
  __esModule: true,
  default: () => ({ isAuthenticated: true, isAnonymous: false, isLoadingQuota: false, usageAccess: null }),
}));
const catalog = {
  thumbnail: { generatePerImage: 12, editPerImage: 18, variationPerImage: 8 },
  ctr: { audit: 2, auditWithPersonas: 3, generatePerConcept: 15 },
};
jest.mock("../../../../hooks/useStudioCapabilities", () => ({
  useStudioStartAvailability: () => ({ available: true, message: null }),
  useStudioPricing: () => catalog,
  useStudioCapabilities: () => ({ data: undefined }),
  studioStartUnavailableMessage: () => "Starting new work is temporarily unavailable.",
}));
jest.mock("../AIThumbnailsLayout", () => ({ __esModule: true, default: ({ children }: any) => <main>{children}</main> }));
jest.mock("../components/BuyCreditsModal", () => ({ BuyCreditsModal: () => null }));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    projects: jest.fn(),
    project: jest.fn(),
    patchProject: jest.fn(), youtubeSource: jest.fn(),
    asset: jest.fn(),
    quote: jest.fn(),
    start: jest.fn(),
    operation: jest.fn(),
    exportSelection: jest.fn(),
  },
  studioError: (e: any) => ({ code: "ERROR", message: e.message }),
  downloadStudioBlob: jest.fn(),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  require("../../../../api/ctr").ctrApi.getQuota.mockResolvedValue({ mode: "credits", creditInfo: { balance: 100, reserved: 0, available: 100 }, pricing: null });
  Object.defineProperty(global, "crypto", { configurable: true, value: { randomUUID: () => "44444444-4444-4444-8444-444444444444" } });
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
});
afterEach(() => client.clear());
const page = (path: string, element: React.ReactNode) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/ai-thumbnails/projects" element={element} />
          <Route path="/ai-thumbnails/projects/batch" element={element} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("projects list", () => {
  it("hides a project from the list as a secondary action and shows hidden projects on request", async () => {
    const visible = studioProject({ id: "11111111-1111-4111-8111-000000000001", name: "Visible video" });
    const hidden = studioProject({ id: "11111111-1111-4111-8111-000000000002", name: "Hidden video", archived: true });
    api.projects.mockImplementation(async (params) => ({ items: params?.archived ? [visible, hidden] : [visible], nextCursor: null }));
    api.project.mockImplementation(async (id) => (id === visible.id ? { ...visible, lockVersion: 4 } : { ...hidden, lockVersion: 7 }));
    api.patchProject.mockImplementation(async (id, _lock, patch) => ({ ...(id === visible.id ? visible : hidden), ...patch }) as StudioProject);
    page("/ai-thumbnails/projects", <StudioProjectsPage />);
    fireEvent.keyDown(await screen.findByRole("button", { name: "Actions for Visible video" }), { key: "Enter" });
    expect(screen.queryByRole("menuitem", { name: /archive/i })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Hide from list" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(visible.id, 4, { archived: true }));
    fireEvent.click(screen.getByRole("button", { name: "Show hidden projects" }));
    const hiddenLink = await screen.findByRole("link", { name: "Hidden video" });
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    // A hidden project opens normally.
    expect(hiddenLink).toHaveAttribute("href", `/ai-thumbnails/projects/${hidden.id}`);
    fireEvent.keyDown(screen.getByRole("button", { name: "Actions for Hidden video" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Show in list" }));
    await waitFor(() => expect(api.patchProject).toHaveBeenCalledWith(hidden.id, 7, { archived: false }));
  });
});

describe("batch", () => {
  const ids = ["22222222-0000-4000-8000-000000000001", "22222222-0000-4000-8000-000000000002"];
  let projects: StudioProject[];
  let operations: Map<string, StudioOperation>;
  beforeEach(() => {
    operations = new Map();
    projects = ids.map((id, index) => studioProject({ id, name: `Video ${index + 1}`, currentRevisionId: `revision-${index}` }));
    projects[1].archived = true; // hidden projects can be part of a batch: the start restores them
    api.projects.mockResolvedValue({ items: projects, nextCursor: null });
    api.project.mockImplementation(async (id) => projects.find((project) => project.id === id)!);
    api.quote.mockImplementation(async (input) => {
      const op = studioOperation({
        id: "55555555-0000-4000-8000-000000000001",
        quotedCredits: input.items.length * 15,
        items: input.items.map((item, index) => ({ ...studioOperation().items[0], ...item, id: `item-${index}`, quotedCredits: 15 })),
      });
      operations.set(op.id, op);
      return op;
    });
    api.start.mockImplementation(async (id) => {
      const started = { ...operations.get(id)!, state: "running" as const, startedAt: new Date().toISOString() };
      operations.set(id, started);
      return started;
    });
    api.operation.mockImplementation(async (id) => operations.get(id)!);
  });
  const row = (name: string) => within(screen.getByRole("heading", { name }).closest("li")!);
  it("generates every video in one click at the total price, with each video's price shown", async () => {
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByRole("button", { name: "Create all 60 credits" })).toBeEnabled();
    // Each video shows its own number and price.
    expect(row("Video 1").getByText("30 credits")).toBeInTheDocument();
    expect(row("Video 2").getByText("30 credits")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Thumbnails for Video 1" })).getByRole("radio", { name: "1" }));
    expect(row("Video 1").getByText("15 credits")).toBeInTheDocument();
    expect(row("Video 2").getByText("30 credits")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Create all 45 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledTimes(1);
    expect(api.quote.mock.calls[0][0].items.map((item) => item.projectId)).toEqual([ids[0], ids[1], ids[1]]);
    expect(api.start.mock.calls[0][1]).toBe(JSON.parse(localStorage.getItem("thumbnail-studio:start:v1:55555555-0000-4000-8000-000000000001")!).key);
    // Progress for the whole batch, and a place for each image under its video.
    expect(await screen.findByRole("progressbar", { name: "0 of 3 thumbnails ready" })).toBeInTheDocument();
    expect(within(row("Video 1").getByRole("list", { name: "Thumbnails of Video 1" })).getAllByRole("listitem")).toHaveLength(1);
    expect(within(row("Video 2").getByRole("list", { name: "Thumbnails of Video 2" })).getAllByRole("listitem")).toHaveLength(2);
    // The work cannot be bought twice by accident.
    expect(screen.queryByRole("button", { name: /^Create/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/get total price|confirm and start/i)).not.toBeInTheDocument();
  });
  it("offers nothing to create until the videos are read", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    api.project.mockImplementation(async (id) => { await held; return projects.find((project) => project.id === id)!; });
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByRole("heading", { name: "Several videos" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Create/ })).not.toBeInTheDocument();
    release();
    expect(await screen.findByRole("button", { name: "Create all 60 credits" })).toBeEnabled();
  });
  it("never starts on details changed in another tab, and shows them first", async () => {
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    const create = await screen.findByRole("button", { name: "Create all 60 credits" });
    projects[0] = { ...projects[0], name: "Renamed elsewhere", currentRevisionId: "revision-new" };
    fireEvent.click(create);
    expect(await screen.findByText(/details changed in another tab/i)).toBeInTheDocument();
    expect(api.quote).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Renamed elsewhere" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create all 60 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote.mock.calls[0][0].items[0].revisionId).toBe("revision-new");
  });
  it("waits for one more click when the price changed", async () => {
    api.quote.mockImplementationOnce(async (input) => {
      const op = studioOperation({ id: "55555555-0000-4000-8000-000000000001", quotedCredits: 80, items: input.items.map((item, index) => ({ ...studioOperation().items[0], ...item, id: `item-${index}` })) });
      operations.set(op.id, op);
      return op;
    });
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    fireEvent.click(await screen.findByRole("button", { name: "Create all 60 credits" }));
    expect(await within(screen.getByRole("region", { name: "Create and download" })).findByText(/The price is now 80 credits\./)).toBeInTheDocument();
    expect(api.start).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Create all" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledTimes(1);
  });
  it("says what each video still needs, and starts nothing until it has it", async () => {
    const { currentRevision } = projects[0];
    projects[0] = { ...projects[0], currentRevision: { ...currentRevision, brief: { ...currentRevision.brief, videoTitle: " " } } };
    projects[1] = { ...projects[1], youtubeChannelId: null };
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByText("This video has no title yet.")).toBeInTheDocument();
    expect(row("Video 1").getByRole("link", { name: "Add a title" })).toHaveAttribute("href", `/ai-thumbnails/projects/${ids[0]}?tab=video`);
    // The other one can be created on its own, at its own price.
    expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeEnabled();
    expect(screen.getByText("For 1 of 2 videos")).toBeInTheDocument();
  });
  it("prices only the videos it can create for, and takes a missing link in place", async () => {
    projects[1] = { ...projects[1], youtubeChannelId: null };
    api.youtubeSource.mockResolvedValue({ id: "source-one", state: "succeeded", artifact: { kind: "youtube_source", metadata: { videoId: "dQw4w9WgXcQ", title: "From YouTube", description: "About", channelId: "channel-one", channelTitle: "Channel" } } } as never);
    api.patchProject.mockImplementation(async (id, _lock, patch) => {
      projects = projects.map((project) => (project.id === id ? { ...project, youtubeChannelId: projects[0].youtubeChannelId } : project));
      expect(patch).toMatchObject({ sourceProposalOperationId: "source-one", briefInput: { videoTitle: projects[1].currentRevision.briefInput.videoTitle } });
      return projects.find((project) => project.id === id)!;
    });
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeEnabled();
    expect(row("Video 2").getByText("With other videos, creating needs its YouTube link.")).toBeInTheDocument();
    fireEvent.click(row("Video 2").getByRole("button", { name: "Add the link" }));
    const link = row("Video 2").getByRole("textbox", { name: "YouTube link" });
    fireEvent.change(link, { target: { value: "https://youtu.be/short" } });
    fireEvent.click(row("Video 2").getByRole("button", { name: "Save" }));
    expect(await row("Video 2").findByRole("alert")).toHaveTextContent("This link leads to no YouTube video.");
    fireEvent.change(link, { target: { value: "https://youtu.be/dQw4w9WgXcQ" } });
    fireEvent.click(row("Video 2").getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Create all 60 credits" })).toBeEnabled());
    expect(api.youtubeSource).toHaveBeenCalledWith(ids[1], 1, "https://youtu.be/dQw4w9WgXcQ");
  });
  it("keeps the number chosen for a video after a reload", async () => {
    const first = page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    fireEvent.click(within(await screen.findByRole("radiogroup", { name: "Thumbnails for Video 1" })).getByRole("radio", { name: "1" }));
    expect(await screen.findByRole("button", { name: "Create all 45 credits" })).toBeEnabled();
    first.unmount();
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByRole("button", { name: "Create all 45 credits" })).toBeEnabled();
  });
  it("says from the choice which videos can only be downloaded together with the others", async () => {
    projects[1] = { ...projects[1], youtubeChannelId: null };
    api.projects.mockResolvedValue({ items: projects, nextCursor: null });
    page("/ai-thumbnails/projects/batch", <StudioBatchReview />);
    const [first, second] = [await screen.findByRole("checkbox", { name: "Video 1" }), screen.getByRole("checkbox", { name: "Video 2" })];
    expect(second).toHaveAccessibleDescription("No YouTube link: create it on its own");
    fireEvent.click(first);
    expect(second).toHaveAccessibleDescription("Needs its YouTube link");
    fireEvent.click(second);
    expect(screen.getByRole("status")).toHaveTextContent("New thumbnails can be created for 1 of the 2 videos. You can add a missing YouTube link next.");
    expect(screen.getByRole("button", { name: "Continue with 2 videos" })).toBeEnabled();
  });
  it("retries only what failed, at its own price", async () => {
    const item = { ...studioOperation().items[0], projectId: ids[0], revisionId: "revision-0", quotedCredits: 15 };
    const done = studioOperation({
      id: "66666666-0000-4000-8000-000000000001", state: "partial", startedAt: "2026-09-26T10:00:00Z", finishedAt: "2026-09-26T10:01:00Z",
      items: [{ ...item, id: "made", state: "succeeded", actualCredits: 15 }, { ...item, id: "lost", input: { ...item.input, conceptIndex: 1 }, state: "failed", errorCode: "PROVIDER_RATE_LIMIT", retryable: true, retryMode: "identical_item" }],
    });
    operations.set(done.id, done);
    localStorage.setItem(`thumbnail-studio:operations:clerk:alice:batch:${ids.join(",")}`, JSON.stringify([done.id]));
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByText("One thumbnail wasn’t created")).toBeInTheDocument();
    expect(row("Video 1").getByText(/The image service is busy.*No credits were charged\./)).toBeInTheDocument();
    fireEvent.click(row("Video 1").getByRole("button", { name: "Retry 15 credits" }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
    expect(api.quote).toHaveBeenCalledWith({ items: [{ projectId: ids[0], revisionId: "revision-0", action: "generate", input: { conceptCount: 1, conceptIndex: 1, quality: "high" } }], retryOfItemId: "lost" });
    // Being tried again: the failure leaves, the place of the image is back.
    await waitFor(() => expect(screen.queryByText("One thumbnail wasn’t created")).not.toBeInTheDocument());
  });
  it("offers the download first once there are thumbnails, and keeps the ticks after a reload", async () => {
    const version = (id: string, projectId: string) => ({ id, projectId, revisionId: "revision-one", assetId: `asset-${id}`, asset: { id: `asset-${id}`, url: `/${id}.png`, urlExpiresAt: "2099-01-01T00:00:00Z" }, outputFormat: "landscape", kind: "generation", parentVersionId: null, operationItemId: null, instruction: null, editing: null, validation: null, createdAt: "2026-09-26T10:00:00Z" }) as unknown as StudioProject["versions"][number];
    projects = projects.map((project, index) => ({ ...project, versions: [version(`v${index}a`, project.id), version(`v${index}b`, project.id)], selectedVersionId: index ? `v${index}a` : null }));
    api.exportSelection.mockResolvedValue(new Blob(["zip"]));
    const first = page("/ai-thumbnails/projects/batch", <StudioBatchReview />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Video 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Video 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue with 2 videos" }));
    // One per video is ticked already. Making more is the second choice, at its price.
    expect(await screen.findByRole("button", { name: "Download 2 thumbnails" })).toBeEnabled();
    expect(await screen.findByRole("button", { name: "Create 4 more 60 credits" })).toBeEnabled();
    fireEvent.click(row("Video 1").getByRole("button", { name: "Select thumbnail 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Download 3 thumbnails" }));
    await waitFor(() => expect(downloadStudioBlob).toHaveBeenCalledWith(expect.any(Blob), "thumbnail-choices.zip"));
    expect(api.exportSelection).toHaveBeenCalledWith(["v0a", "v0b", "v1a"], "png", "original");
    expect(api.patchProject).not.toHaveBeenCalled();
    // Nothing ticked: one click ticks them all.
    fireEvent.click(row("Video 1").getByRole("button", { name: "Select thumbnail 1" }));
    fireEvent.click(row("Video 1").getByRole("button", { name: "Select thumbnail 2" }));
    fireEvent.click(row("Video 2").getByRole("button", { name: "Select thumbnail 1" }));
    expect(screen.getByRole("button", { name: /^Download/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Select all" }));
    expect(await screen.findByRole("button", { name: "Download 4 thumbnails" }, { timeout: 3000 })).toBeEnabled();
    fireEvent.click(row("Video 2").getByRole("button", { name: "Select thumbnail 2" }));
    first.unmount();
    page(`/ai-thumbnails/projects/batch?projects=${ids.join(",")}`, <StudioBatchReview />);
    expect(await screen.findByRole("button", { name: "Download 3 thumbnails" })).toBeEnabled();
  });
});

it("shows unfinished work and an unselected ready preview independently of selection", async () => {
  const ready = studioProject({ id: 'ready', name: 'Ready project', latestVersion: { id: 'ready-version', assetId: 'ready-asset', outputFormat: 'landscape', asset: { id: 'ready-asset', url: '/ready.png', urlExpiresAt: '2099-01-01T00:00:00Z' } } as any });
  api.projects.mockResolvedValue({ items: [ready,
    studioProject({ id: 'waiting', work: { state: 'queued', activeCount: 1 } }),
    studioProject({ id: 'creating', work: { state: 'dispatching', activeCount: 1 } }),
    studioProject({ id: 'failed', work: { state: 'failed', activeCount: 0 } }),
    studioProject({ id: 'draft' })], nextCursor: null });
  page('/ai-thumbnails/projects', <StudioProjectsPage />);
  expect(await screen.findByText('Ready to choose')).toBeInTheDocument();
  // The link beside the image carries the name; the image is not announced twice.
  expect(screen.getByRole('link', { name: 'Ready project' })).toHaveAttribute('href', '/ai-thumbnails/projects/ready');
  expect(screen.getByRole('list', { name: 'Projects' }).querySelector('img')).toHaveAttribute('src', '/ready.png');
  expect(screen.getByText('Waiting')).toBeInTheDocument();
  expect(screen.getByText('Creating')).toBeInTheDocument();
  expect(screen.getByText('Failed')).toBeInTheDocument();
  expect(screen.getAllByText('No thumbnail yet').length).toBeGreaterThan(0);
  expect(api.project).not.toHaveBeenCalled();
});
