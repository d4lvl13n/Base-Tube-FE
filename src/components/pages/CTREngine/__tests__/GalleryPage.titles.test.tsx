import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import GalleryPage from "../GalleryPage";
import api from "../../../../api/index";
import { downloadGalleryThumbnail } from "../../../../api/galleryThumbnails";

jest.mock("../../../../api/index", () => ({ __esModule: true, default: { get: jest.fn(), delete: jest.fn() } }));
jest.mock("../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../../../../hooks/useCTREngine", () => ({ __esModule: true, default: () => ({ isAuthenticated: true, isAnonymous: false }) }));
jest.mock("../../../../api/galleryThumbnails", () => ({ downloadGalleryThumbnail: jest.fn() }));
jest.mock("../components/studio/OpenThumbnailProject", () => ({ OpenThumbnailProject: () => <p>Open in a project</p> }));

const get = api.get as jest.Mock;
const remove = api.delete as jest.Mock;
const image = (id: number | string, extra: object = {}) => ({ id, thumbnailUrl: `https://example.invalid/${id}.png`, size: "1536x864", quality: "high", style: "", downloadCount: 0, createdAt: "2026-10-30T10:00:00.000Z", shareUrl: null, prompt: `Prompt ${id}`, title: `Video ${id}`, ...extra });
let saved: ReturnType<typeof image>[];
let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  get.mockImplementation(async (url: string) => {
    const query = new URLSearchParams(url.split("?")[1]);
    const [offset, limit] = [Number(query.get("offset")), Number(query.get("limit"))];
    return { data: { data: { thumbnails: saved.slice(offset, offset + limit), pagination: { total: saved.length, limit, offset, hasMore: offset + limit < saved.length } } } };
  });
  remove.mockImplementation(async (url: string) => { saved = saved.filter(({ id }) => !url.endsWith(`/${id}`)); });
});
afterEach(() => client.clear());

const Address = () => <output data-testid="address">{useLocation().search}</output>;
const open = (search = "") => render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/", `/ai-thumbnails/gallery${search}`]} initialIndex={1}><GalleryPage /><Address /></MemoryRouter></QueryClientProvider>);
const wall = () => screen.findByRole("list", { name: "Images" });
const address = () => screen.getByTestId("address").textContent;

it("titles a Studio image with its video's name, never the prompt sent to the image model", async () => {
  saved = [
    image(1, { prompt: "Apply the requested image changes. Preserve identity, composition…", title: "From Bronze to Unreal in 30 days", studio: true }),
    image(2, { prompt: "A neon city at night", title: null }),
    image(3, { prompt: "Apply the requested image changes. Preserve identity, composition…", title: null }),
  ];
  open();
  expect(within(await wall()).getByRole("link", { name: "From Bronze to Unreal in 30 days" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Apply the requested image changes/ })).not.toBeInTheDocument();
  // An older image without a project keeps its own prompt.
  expect(screen.getByRole("link", { name: "A neon city at night" })).toBeInTheDocument();
});

it("shows more images on request and does not skip one after a deletion", async () => {
  saved = Array.from({ length: 45 }, (_, index) => image(index + 1));
  open("?image=3");
  expect(within(await screen.findByRole("list", { name: "Images", hidden: true })).getAllByRole("listitem", { hidden: true })).toHaveLength(20);
  expect(get.mock.calls[0][0]).toBe("/api/v1/users/me/thumbnails?compositions=true&limit=20&offset=0");
  // Deleting is a step inside the detail, and asks first.
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Delete image" }));
  await waitFor(() => expect(address()).toBe(""));
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith("/api/v1/users/me/thumbnails/3");
  expect(screen.queryByRole("link", { name: "Video 3" })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  await waitFor(() => expect(get).toHaveBeenLastCalledWith("/api/v1/users/me/thumbnails?compositions=true&limit=20&offset=19"));
  expect(await screen.findByRole("link", { name: "Video 21" })).toBeInTheDocument();
});

it("searches the whole library, not only what is on screen, and keeps the search in the address", async () => {
  saved = Array.from({ length: 130 }, (_, index) => image(index + 1, index === 125 ? { title: "Glass bridge" } : {}));
  open();
  await wall();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search images" }), { target: { value: "bridge glass" } });
  expect(await screen.findByRole("link", { name: "Glass bridge" }, { timeout: 4000 })).toBeInTheDocument();
  expect(address()).toBe("?q=bridge+glass");
  expect(get.mock.calls.map(([url]) => url.split("?")[1])).toEqual(["compositions=true&limit=20&offset=0", "compositions=true&limit=100&offset=20", "compositions=true&limit=100&offset=120"]);
  expect(within(await wall()).getAllByRole("listitem")).toHaveLength(1);
  fireEvent.change(screen.getByRole("searchbox", { name: "Search images" }), { target: { value: "nothing like it" } });
  fireEvent.click(await screen.findByRole("button", { name: "Show all images" }));
  await waitFor(() => expect(address()).toBe(""));
  expect(screen.getByRole("searchbox", { name: "Search images" })).toHaveValue("");
});

it("opens an image over the wall, goes to the next one with the keyboard, and closes back to the wall", async () => {
  saved = [image(1), image(2), image(3)];
  open("?q=video");
  fireEvent.click(await screen.findByRole("link", { name: "Video 1" }));
  expect(await screen.findByRole("dialog", { name: "Thumbnail details" })).toBeInTheDocument();
  expect(address()).toBe("?q=video&image=1");
  expect(screen.getByRole("button", { name: "Previous image" })).toBeDisabled();
  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(await screen.findByRole("heading", { name: "Video 2" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close thumbnail details" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(address()).toBe("?q=video");
});

it("takes the focus into an image and gives it back, and edits it only through a project", async () => {
  saved = [image(1)];
  open();
  const opener = within(await wall()).getByRole("link", { name: "Video 1" });
  opener.focus();
  fireEvent.click(opener);
  const viewer = within(await screen.findByRole("dialog", { name: "Thumbnail details" }));
  await waitFor(() => expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true));
  expect(viewer.getByText("Open in a project")).toBeInTheDocument();
  expect(viewer.queryByRole("textbox")).toBeNull();
  fireEvent.click(viewer.getByRole("button", { name: "Close thumbnail details" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(within(screen.getByRole("list", { name: "Images" })).getByRole("link", { name: "Video 1" })).toHaveFocus());
});

it("saves the look of an image in place, without a second dialog", async () => {
  saved = [image(1)];
  open("?image=1");
  fireEvent.click(await screen.findByRole("button", { name: "Save this look" }));
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(await screen.findByRole("button", { name: "Save this look" })).toBeInTheDocument();
});

it("shares from inside the detail, and only an image that has a public page", async () => {
  saved = [image(1, { shareUrl: "/t/abc" }), image(2, { studio: true })];
  open("?image=1");
  fireEvent.click(await screen.findByRole("button", { name: "Share" }));
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  expect(screen.getByRole("textbox", { name: "Link to this thumbnail" })).toHaveValue(`${window.location.origin}/t/abc`);
  expect(screen.getByRole("link", { name: "Share on X" })).toHaveAttribute("href", expect.stringContaining(encodeURIComponent(`${window.location.origin}/t/abc`)));
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  fireEvent.click(await screen.findByRole("button", { name: "Next image" }));
  await screen.findByRole("heading", { name: "Video 2" });
  // It belongs to a project: private, and deleted with it.
  expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Download" }));
  await waitFor(() => expect(downloadGalleryThumbnail).toHaveBeenCalledWith(2, 'Video 2'));
});

it("shows a composition with the images: found by its title, opened by its address, downloaded, never deleted alone", async () => {
  const id = "a1b2c3d4-0000-4000-8000-000000000001";
  saved = [image(1), image(id, { prompt: "", title: "City Duo", studio: true, projectId: "project-one" })];
  open("?q=city");
  expect(await screen.findByRole("link", { name: "City Duo" })).toHaveAttribute("href", expect.stringContaining(`image=${id}`));
  fireEvent.click(screen.getByRole("link", { name: "City Duo" }));
  await screen.findByRole("dialog", { name: "Thumbnail details" });
  fireEvent.click(screen.getByRole("button", { name: "Download" }));
  await waitFor(() => expect(downloadGalleryThumbnail).toHaveBeenCalledWith(id, "City Duo"));
  ["Share", "Delete", "Save this look"].forEach((name) => expect(screen.queryByRole("button", { name })).not.toBeInTheDocument());
});

it("says why an image cannot be deleted and keeps it", async () => {
  saved = [image(1)];
  remove.mockRejectedValue({ response: { status: 409, data: { error: { message: "Delete its edited thumbnails before deleting this base image." } } } });
  open("?image=1");
  fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete image" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Delete its edited thumbnails before deleting this base image.");
  expect(address()).toBe("?image=1");
});

it("offers one way to start when there is nothing, and a retry when the list cannot be read", async () => {
  saved = [];
  const view = open();
  expect(await screen.findByText("No images yet")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Create a thumbnail" })).toHaveAttribute("href", "/ai-thumbnails/generate");
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  view.unmount();
  client.clear();
  get.mockRejectedValue(new Error("down"));
  open();
  const retry = await screen.findByRole("button", { name: "Retry" }, { timeout: 4000 });
  expect(screen.queryByText("No images yet")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open projects" })).toHaveAttribute("href", "/ai-thumbnails/projects");
  saved = [image(1)];
  get.mockResolvedValue({ data: { data: { thumbnails: saved, pagination: { hasMore: false } } } });
  fireEvent.click(retry);
  expect(await screen.findByRole("link", { name: "Video 1" })).toBeInTheDocument();
});
