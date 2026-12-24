import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CompositionEditor } from "../../../../studio/compose/CompositionEditor";
import { downloadStudioBlob, thumbnailStudioApi } from "../../../../api/thumbnailStudio";
import { variantsFor } from "../../../../studio/compose/model";
import { activeDesign, emptyDesign, photo } from "../../../../types/studioComposition";

jest.mock("../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:test" }));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    designLibrary: jest.fn(),
    upload: jest.fn(),
    asset: jest.fn(),
    previewDesign: jest.fn(),
    compose: jest.fn(),
    frames: jest.fn(),
    saveTemplate: jest.fn(),
    exportVersion: jest.fn(),
  },
  downloadStudioBlob: jest.fn(),
  studioError: (e: Error) => ({ message: e.message }),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const design = {
  ...emptyDesign(),
  a: { ...photo("left"), zoom: 2 },
  b: photo("right"),
  logo: { assetId: "logo", width: 140, position: "top-left" },
};
const template = { templateId: "duo", name: "Duo", design };
const library = { fonts: ["condensed"], assets: [], templates: [template], videos: [], nextPage: null };
const stored = "thumbnail-studio:compose:v1:clerk:test:new";
let client: QueryClient;
const start = (version?: string, search = "") =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/ai-thumbnails/projects/compose${search}`]}>
        <CompositionEditor account="clerk:test" initialVersion={version} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
const tool = (name: string) => fireEvent.click(within(screen.getByRole("toolbar", { name: "Tools" })).getByRole("button", { name }));
const layer = (name: string) => fireEvent.click(within(screen.getByRole("list", { name: "Layers" })).getByRole("button", { name: new RegExp(`^${name}`) }));
const button = (name: string) => screen.getByRole("button", { name });
const chooseTemplate = async () => {
  await waitFor(() => expect(api.designLibrary).toHaveBeenCalled());
  tool("Layout");
  fireEvent.click(await screen.findByRole("button", { name: "Duo" }));
};
const moreActions = () => fireEvent.keyDown(button("More actions"), { key: "Enter" });

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  localStorage.clear();
  jest.resetAllMocks();
  let sequence = 0;
  Object.defineProperty(global, "crypto", {
    configurable: true,
    value: { randomUUID: () => "fixture-key-" + ++sequence },
  });
  URL.createObjectURL = jest.fn().mockReturnValue("blob:preview");
  URL.revokeObjectURL = jest.fn();
  api.designLibrary.mockResolvedValue(library);
  api.asset.mockImplementation(async (id) => ({ id, url: "blob:" + id }) as any);
  api.previewDesign.mockResolvedValue(new Blob(["picture"]));
  api.compose.mockImplementation(async (input) => ({
    projectId: "p1",
    outputs: (input.variants || [{}]).map((v: any, i) => ({
      versionId: "v" + i,
      assetId: "asset" + i,
      design: { ...input.changes, ...v },
    })),
  }));
});
afterEach(() => client.clear());

test("template → two real images → three layouts → B → edit badge only → save template", async () => {
  api.upload.mockImplementation(async (file) => ({ id: file.name, url: "blob:" + file.name }) as any);
  start();
  await chooseTemplate();
  layer("Left image");
  tool("Image");
  fireEvent.change(await screen.findByLabelText("Upload up to 2"), {
    target: { files: [new File(["a"], "one.png", { type: "image/png" }), new File(["b"], "two.png", { type: "image/png" })] },
  });
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  fireEvent.click(button("Save in 3 layouts"));
  await waitFor(() => expect(button("Version B")).toBeEnabled());
  expect(api.compose.mock.calls[0][0]).toMatchObject({
    templateId: "duo",
    changes: { logo: design.logo, a: { assetId: "one.png", zoom: 2 }, b: { assetId: "two.png" } },
    variants: [{ layout: "diagonal" }, { layout: "split" }, { layout: "inset" }],
  });
  fireEvent.click(button("Version B"));
  tool("Text");
  fireEvent.change(screen.getByLabelText("Badge"), { target: { value: "NOW" } });
  // Only a saved version can be downloaded.
  expect(screen.queryByRole("button", { name: "Download" })).toBeNull();
  fireEvent.click(button("Save new version"));
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(2));
  expect(api.compose.mock.calls[1][0]).toMatchObject({
    versionId: "v1",
    changes: { layout: "split", title: { badge: "NOW" }, logo: design.logo },
  });
  api.saveTemplate.mockResolvedValue({ ...template, templateId: "v0", name: "New duo" });
  expect(await screen.findByRole("button", { name: "Download" })).toBeEnabled();
  moreActions();
  fireEvent.click(await screen.findByRole("menuitem", { name: "Save as a template" }));
  fireEvent.change(await screen.findByLabelText("Template name"), { target: { value: "New duo" } });
  fireEvent.click(button("Save"));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(api.saveTemplate).toHaveBeenCalledWith("v0", "New duo");
  moreActions();
  expect(await screen.findByRole("menuitem", { name: "Template: New duo" })).toHaveAttribute("aria-disabled", "true");
});

test("a template picked in the search starts a design, even one of a later page", async () => {
  const other = { ...template, templateId: "older", name: "Older duo" };
  api.designLibrary.mockImplementation(async ({ page = 1 }) => (page === 1 ? { ...library, nextPage: 2 } : { ...library, templates: [other] }) as any);
  start(undefined, "?template=older");
  await waitFor(() => expect(screen.getByRole("toolbar", { name: "Tools" })).toBeInTheDocument());
  tool("Layout");
  // The first page of templates is on the panel; the design came from the second one.
  expect(await screen.findByRole("button", { name: "Duo" })).not.toHaveAttribute("aria-current");
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  fireEvent.click(button("Save in 3 layouts"));
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(1));
  expect(api.compose.mock.calls[0][0]).toMatchObject({ templateId: "older" });
});

test("opens the project on the version that is on screen, and names the file after the project", async () => {
  api.exportVersion.mockResolvedValue(new Blob(["jpeg"]));
  start();
  await chooseTemplate();
  tool("Text");
  fireEvent.change(screen.getByLabelText("Badge"), { target: { value: "NOW" } });
  fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "City Duo" } });
  fireEvent.click(button("Save in 3 layouts"));
  await waitFor(() => expect(button("Version B")).toBeEnabled());
  fireEvent.click(button("Version B"));
  expect(screen.getByRole("link", { name: "Open project" })).toHaveAttribute("href", "/ai-thumbnails/projects/p1?version=v1");
  fireEvent.click(button("Download"));
  await waitFor(() => expect(downloadStudioBlob).toHaveBeenCalledWith(expect.any(Blob), "City Duo.jpg"));
});

test("existing version reopens, phone preview does not save, uncertain retry reuses key", async () => {
  api.designLibrary.mockResolvedValue({ ...library, design });
  start("saved");
  await screen.findByAltText("Your thumbnail", {}, { timeout: 2000 });
  fireEvent.click(button("See it at phone size"));
  expect(screen.getByLabelText("Example duration")).toBeVisible();
  expect(api.compose).not.toHaveBeenCalled();
  tool("Text");
  fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "New" } });
  api.compose.mockRejectedValueOnce(new Error("Retry"));
  fireEvent.click(button("Save new version"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Retry");
  fireEvent.click(button("Save new version"));
  expect(await screen.findByRole("button", { name: "Download" })).toBeEnabled();
  expect(api.compose).toHaveBeenCalledTimes(2);
  expect(api.compose.mock.calls[0][0]).toEqual(api.compose.mock.calls[1][0]);
  expect(api.compose.mock.calls[1][0]).toMatchObject({ versionId: "saved", changes: { title: { text: "New" } } });
});

test("two timestamps in original order and no paid action", async () => {
  start();
  await waitFor(() => expect(api.designLibrary).toHaveBeenCalled());
  api.designLibrary.mockResolvedValue({ ...library, videos: [{ videoId: 15, title: "Review", duration: 30 }] });
  tool("Image");
  // Radix tabs change on mouse down.
  fireEvent.mouseDown(await screen.findByRole("tab", { name: "From a video" }));
  fireEvent.click(await screen.findByRole("combobox", { name: "Base.Tube video" }));
  fireEvent.click(screen.getByRole("option", { name: "Review" }));
  api.frames.mockResolvedValue({ assetIds: ["first", "second"] });
  const seconds = screen.getByRole("textbox", { name: "Seconds" });
  fireEvent.change(seconds, { target: { value: "10, soon" } });
  fireEvent.click(button("Use this frame"));
  expect(screen.getByText("Write up to 2 times in seconds, separated by commas.")).toBeVisible();
  expect(api.frames).not.toHaveBeenCalled();
  fireEvent.change(seconds, { target: { value: "10, 4.5" } });
  fireEvent.click(button("Use these 2 frames"));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(button("Save as a project")).toBeEnabled();
  expect(api.frames).toHaveBeenCalledWith(expect.objectContaining({ videoId: 15, seconds: [10, 4.5] }));
  expect(api.compose).not.toHaveBeenCalled();
});

test("inactive assets disappear from requests and unavailable variants are not offered", () => {
  const single = activeDesign({ ...design, layout: "single" });
  expect(single.b).toBeUndefined();
  expect(variantsFor(single)).toBeUndefined();
});

test("swap keeps the crops with their pictures and a fresh start detaches the old project", async () => {
  api.designLibrary.mockResolvedValue({ ...library, design });
  start("saved");
  await screen.findByRole("group", { name: "Thumbnail" });
  expect(screen.getByLabelText("Zoom")).toHaveValue("2");
  fireEvent.click(button("Swap images"));
  expect(screen.getByLabelText("Zoom")).toHaveValue("1");
  layer("Right image");
  expect(screen.getByLabelText("Zoom")).toHaveValue("2");
  tool("Layout");
  fireEvent.click(await screen.findByRole("button", { name: "Start over" }));
  expect(await screen.findByRole("button", { name: "Save as a project" })).toBeDisabled();
  expect(screen.getByLabelText("Project name")).toBeVisible();
  expect(api.compose).not.toHaveBeenCalled();
  // Undo brings the old work and its project back.
  fireEvent.click(button("Undo"));
  fireEvent.click(await screen.findByRole("button", { name: "Save new version" }));
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(1));
  expect(api.compose.mock.calls[0][0]).toMatchObject({ versionId: "saved" });
});

test("a private library image reaches the render by ID only", async () => {
  start();
  await waitFor(() => expect(api.designLibrary).toHaveBeenCalled());
  tool("Layout");
  fireEvent.click(await screen.findByRole("radio", { name: "One image" }));
  api.designLibrary.mockResolvedValue({
    ...library,
    assets: [
      { assetId: "asset1", name: "Real shot", width: 300, height: 200, url: "blob:private", urlExpiresAt: "soon" },
    ],
  });
  tool("Image");
  fireEvent.click(await screen.findByRole("button", { name: "Real shot" }));
  fireEvent.click(await screen.findByRole("button", { name: "Save as a project" }));
  await screen.findByRole("link", { name: "Open project" });
  expect(screen.getByRole("link", { name: "Open project" })).toHaveAttribute("href", "/ai-thumbnails/projects/p1?version=v0");
  expect(api.compose.mock.calls[0][0].changes.a.assetId).toBe("asset1");
  expect(JSON.stringify(api.compose.mock.calls[0][0])).not.toContain("blob:private");
  expect(localStorage.getItem(stored) ?? "").not.toContain("blob:private");
  expect(api.upload).not.toHaveBeenCalled();
});

test("refuses more files than the thumbnail has room for before sending any", async () => {
  start();
  await waitFor(() => expect(api.designLibrary).toHaveBeenCalled());
  tool("Image");
  const file = () => new File(["a"], "one.png", { type: "image/png" });
  fireEvent.change(await screen.findByLabelText("Upload up to 2"), { target: { files: [file(), file(), file()] } });
  expect(await screen.findByRole("alert")).toHaveTextContent("There is room for 2 images.");
  expect(api.upload).not.toHaveBeenCalled();
});

test("unsaved work survives a reload of this page and is forgotten once saved", async () => {
  const first = start();
  await chooseTemplate();
  tool("Text");
  fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Still here" } });
  first.unmount();
  const second = start();
  tool("Text");
  expect(screen.getByRole("textbox", { name: "Text" })).toHaveValue("Still here");
  fireEvent.click(button("Save as a project"));
  await screen.findByRole("link", { name: "Open project" });
  expect(api.compose.mock.calls[0][0]).toMatchObject({ templateId: "duo", changes: { title: { text: "Still here" } } });
  await waitFor(() => expect(localStorage.getItem(stored)).toBeNull());
  second.unmount();
  start("another");
  await act(async () => { await Promise.resolve(); });
  expect(screen.queryByDisplayValue("Still here")).not.toBeInTheDocument();
});

test("the keyboard moves what is on the canvas", async () => {
  start();
  await chooseTemplate();
  tool("Text");
  fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Hello" } });
  const canvas = within(screen.getByRole("group", { name: "Thumbnail" }));
  expect(screen.getByRole("radio", { name: "Bottom" })).toBeChecked();
  fireEvent.keyDown(canvas.getByRole("button", { name: "Text" }), { key: "ArrowUp" });
  // Placed by hand: it is in none of the three rows any more, until one is chosen.
  screen.getAllByRole("radio", { name: /^(Top|Middle|Bottom)$/ }).forEach((row) => expect(row).not.toBeChecked());
  expect(JSON.parse(localStorage.getItem(stored)!).design.title.place).toEqual({ x: expect.any(Number), y: expect.any(Number) });
  fireEvent.click(screen.getByRole("radio", { name: "Middle" }));
  expect(screen.getByRole("radio", { name: "Middle" })).toBeChecked();
  expect(JSON.parse(localStorage.getItem(stored)!).design.title).not.toHaveProperty("place");
  const split = canvas.getByRole("slider", { name: "Split" });
  const before = Number(split.getAttribute("aria-valuenow"));
  fireEvent.keyDown(split, { key: "ArrowRight" });
  expect(Number(split.getAttribute("aria-valuenow"))).toBeGreaterThan(before);
  fireEvent.keyDown(document.body, { key: "z", metaKey: true });
  expect(split).toHaveAttribute("aria-valuenow", String(before));
});

test("a video of the computer is opened in the picker, and one that cannot be read says so", async () => {
  Object.assign(URL, { createObjectURL: jest.fn(() => "blob:film"), revokeObjectURL: jest.fn() });
  start();
  await waitFor(() => expect(api.designLibrary).toHaveBeenCalled());
  tool("Image");
  fireEvent.mouseDown(await screen.findByRole("tab", { name: "From a video" }));
  fireEvent.change(screen.getByLabelText("Choose a video on your computer"), { target: { files: [new File(["x"], "trip.mkv", { type: "video/x-matroska" })] } });
  expect(await screen.findByRole("button", { name: "Pick this frame" })).toBeDisabled();
  fireEvent.error(screen.getByLabelText("trip.mkv"));
  expect(await screen.findByRole("alert")).toHaveTextContent("This browser can’t open that video");
  expect(screen.getByLabelText("Choose a video on your computer")).toBeInTheDocument();
  expect(api.upload).not.toHaveBeenCalled();
});

test("a version that cannot load offers a retry and a new design", async () => {
  api.designLibrary.mockRejectedValueOnce(new Error("Try later")).mockResolvedValue({ ...library, design });
  start("saved");
  expect(await screen.findByRole("alert")).toHaveTextContent("Try later");
  expect(screen.getByRole("link", { name: "Start a new design" })).toHaveAttribute("href", "/ai-thumbnails/projects/compose");
  fireEvent.click(button("Retry"));
  expect(await screen.findByRole("group", { name: "Thumbnail" })).toBeInTheDocument();
});

test("a thumbnail made by the AI opens as one image and stays in its project", async () => {
  const whole = { ...design, layout: "single", a: { ...design.a, assetId: "ai-image" }, logo: null } as any;
  delete whole.b;
  api.designLibrary.mockResolvedValue({ ...library, design: whole, opened: { projectId: "p7", kind: "generation" } } as any);
  start("ai-version");
  expect(await screen.findByRole("link", { name: "Open project" })).toHaveAttribute("href", "/ai-thumbnails/projects/p7?version=ai-version");
  // It has no layers to reuse: it is not offered as a template.
  expect(screen.queryByRole("button", { name: "More actions" })).not.toBeInTheDocument();
  tool("Text");
  fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "New words" } });
  fireEvent.click(button("Save new version"));
  await waitFor(() => expect(api.compose).toHaveBeenCalledWith(expect.objectContaining({ versionId: "ai-version", changes: expect.objectContaining({ layout: "single" }) })));
});

test("opening a saved composition leaves the unsaved one where it was", async () => {
  const first = start();
  await chooseTemplate();
  await waitFor(() => expect(localStorage.getItem(stored)).not.toBeNull());
  first.unmount();
  api.designLibrary.mockResolvedValue({ ...library, design } as any);
  const second = start("saved-version");
  await waitFor(() => expect(api.designLibrary).toHaveBeenLastCalledWith(expect.objectContaining({ versionId: "saved-version" })));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
  second.unmount();
  expect(localStorage.getItem(stored)).not.toBeNull();
});

test("saving after undoing past the first save stays in the same project", async () => {
  start();
  await chooseTemplate();
  tool("Text");
  fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "First words" } });
  const save = () => fireEvent.click(screen.getAllByRole("button").find((item) => /^Save/.test(item.textContent || "") && !/3 layouts/.test(item.textContent || ""))!);
  save();
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(1));
  expect(api.compose.mock.calls[0][0]).not.toHaveProperty("versionId");
  await waitFor(() => expect(button("Undo")).toBeEnabled());
  // One step back: the design as it was before its text, so before the save.
  while (!(screen.getByRole("textbox", { name: "Text" }) as HTMLInputElement).value.match(/^$/)) fireEvent.click(button("Undo"));
  save();
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(2));
  expect(api.compose.mock.calls[1][0]).toMatchObject({ versionId: "v0" });
});
