import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CompositionEditor } from "../StudioCompositionPage";
import { thumbnailStudioApi } from "../../../../api/thumbnailStudio";
import { activeDesign, emptyDesign, photo, variantsFor } from "../../../../types/studioComposition";

jest.mock("../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:test" }));
jest.mock("../../../../hooks/useCTREngine", () => ({}));
jest.mock("../AIThumbnailsLayout", () => ({}));
jest.mock("../components/AIThumbnailsSignInOptions", () => ({}));
jest.mock("../components/studio/StudioAuthGate", () => ({}));
jest.mock("../components/studio/StudioControls", () => ({ studioButton: "primary", studioSecondary: "secondary" }));
jest.mock("../../../../api/thumbnailStudio", () => ({
  thumbnailStudioApi: {
    designLibrary: jest.fn(),
    upload: jest.fn(),
    asset: jest.fn(),
    previewDesign: jest.fn(),
    compose: jest.fn(),
    frames: jest.fn(),
    saveTemplate: jest.fn(),
  },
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
let client: QueryClient;
const start = (version?: string) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CompositionEditor account="clerk:test" initialVersion={version} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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
test("template → two real images → B → edit badge only → save template", async () => {
  api.upload.mockImplementation(async (file) => ({ id: file.name, url: "blob:" + file.name }) as any);
  start();
  await screen.findByText("Duo");
  fireEvent.change(screen.getByLabelText("Start with a template"), { target: { value: "duo" } });
  fireEvent.change(screen.getByLabelText("Upload images"), {
    target: { files: [new File(["a"], "one.png"), new File(["b"], "two.png")] },
  });
  await waitFor(() => expect(screen.getByText("Compare 3 variants")).toBeEnabled());
  fireEvent.click(screen.getByText("Compare 3 variants"));
  await waitFor(() => expect(screen.getByText("Version B")).toBeEnabled());
  expect(api.compose.mock.calls[0][0]).toMatchObject({
    templateId: "duo",
    changes: { logo: design.logo, a: { assetId: "one.png", zoom: 2 }, b: { assetId: "two.png" } },
    variants: [{ layout: "diagonal" }, { layout: "split" }, { layout: "inset" }],
  });
  fireEvent.click(screen.getByText("Version B"));
  fireEvent.change(screen.getByLabelText("Badge"), { target: { value: "NOW" } });
  expect(screen.queryByText("Export JPEG")).toBeNull();
  fireEvent.click(screen.getByText("Save new version"));
  await waitFor(() => expect(api.compose).toHaveBeenCalledTimes(2));
  expect(api.compose.mock.calls[1][0]).toMatchObject({
    versionId: "v1",
    changes: { layout: "split", title: { badge: "NOW" }, logo: design.logo },
  });
  api.saveTemplate.mockResolvedValue({ ...template, templateId: "v0", name: "New duo" });
  fireEvent.change(await screen.findByLabelText("Template name"), { target: { value: "New duo" } });
  fireEvent.click(screen.getByText("Save template"));
  expect(await screen.findByText("Saved as New duo")).toBeVisible();
  expect(api.saveTemplate).toHaveBeenCalledWith("v0", "New duo");
});
test("existing version reopens, phone preview does not save, uncertain retry reuses key", async () => {
  api.designLibrary.mockResolvedValue({ ...library, design });
  start("saved");
  await screen.findByText("Duo");
  await screen.findByAltText("Current composition", {}, { timeout: 2000 });
  fireEvent.click(screen.getByText("Mobile"));
  expect(screen.getByLabelText("Example duration")).toBeVisible();
  expect(api.compose).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Headline"), { target: { value: "New" } });
  api.compose.mockRejectedValueOnce(new Error("Retry"));
  fireEvent.click(screen.getByText("Save new version"));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByText("Save new version"));
  await screen.findByText("Version A");
  expect(api.compose.mock.calls[0][0]).toEqual(api.compose.mock.calls[1][0]);
  expect(api.compose.mock.calls[1][0]).toMatchObject({ versionId: "saved", changes: { title: { text: "New" } } });
});
test("two timestamps in original order and no paid action", async () => {
  start();
  await screen.findByText("Duo");
  api.designLibrary.mockResolvedValue({ ...library, videos: [{ videoId: 15, title: "Review", duration: 30 }] });
  fireEvent.click(screen.getByText("Video"));
  await screen.findByText("Review");
  fireEvent.change(screen.getByLabelText("Base.Tube video"), { target: { value: "15" } });
  api.frames.mockResolvedValue({ assetIds: ["first", "second"] });
  fireEvent.change(screen.getByLabelText("Seconds in the video"), { target: { value: "10, 4.5" } });
  fireEvent.click(screen.getByText("Extract frames"));
  await waitFor(() => expect(screen.getByText("Save composition")).toBeEnabled());
  expect(api.frames).toHaveBeenCalledWith(expect.objectContaining({ videoId: 15, seconds: [10, 4.5] }));
  expect(api.compose).not.toHaveBeenCalled();
});
test("inactive assets disappear from requests and unavailable variants are not offered", () => {
  const single = activeDesign({ ...design, layout: "single" });
  expect(single.b).toBeUndefined();
  expect(variantsFor(single)).toBeUndefined();
});

test("swap keeps the crops with their pictures and a fresh layout detaches the old project", async () => {
  api.designLibrary.mockResolvedValue({ ...library, design });
  start("saved");
  await screen.findByText("Duo");
  fireEvent.click(screen.getByText("Swap images"));
  expect(screen.getByLabelText("Zoom")).toHaveValue("1");
  fireEvent.click(screen.getByRole("button", { name: /^B ✓/ }));
  expect(screen.getByLabelText("Zoom")).toHaveValue("2");
  fireEvent.change(screen.getByLabelText("Start with a template"), { target: { value: "" } });
  expect(await screen.findByText("Save composition")).toBeDisabled();
  expect(screen.getByLabelText("Project name")).toBeVisible();
  expect(api.compose).not.toHaveBeenCalled();
});

test("a private library image reaches the render by ID only", async () => {
  start();
  await screen.findByText("Duo");
  fireEvent.click(screen.getByText("Single"));
  api.designLibrary.mockResolvedValue({
    ...library,
    assets: [
      { assetId: "asset1", name: "Real shot", width: 300, height: 200, url: "blob:private", urlExpiresAt: "soon" },
    ],
  });
  fireEvent.click(screen.getByText("Studio"));
  fireEvent.click(await screen.findByAltText(/Real shot/));
  fireEvent.click(screen.getByText("Save composition"));
  await screen.findByText("Version A");
  expect(api.compose.mock.calls[0][0].changes.a.assetId).toBe("asset1");
  expect(JSON.stringify(api.compose.mock.calls[0][0])).not.toContain("blob:private");
  expect(api.upload).not.toHaveBeenCalled();
});
