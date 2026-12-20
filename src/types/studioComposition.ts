export const counts = { single: 1, diagonal: 2, split: 2, inset: 2, triptych: 3, grid: 4 } as const;
export type Layout = keyof typeof counts;
export type Photo = { assetId: string; x: number; y: number; zoom: number; saturation: number; brightness: number };
export const slots = ["a", "b", "c", "d"] as const;
export type Slot = (typeof slots)[number];
export type Logo = { assetId: string; position: string; width: number };
export type Design = {
  layout: Layout;
  a: Photo;
  b?: Photo;
  c?: Photo;
  d?: Photo;
  logo: Logo | null;
  title: {
    text: string;
    badge: string;
    position: string;
    font: string;
    size: number;
    color: string;
    outline: string;
    depth: boolean;
  };
  accent: string;
  divider: number;
  division: number;
};
export type Template = { name: string; templateId: string; design: Design };
export type Library = {
  fonts: string[];
  design?: Design;
  templates: Template[];
  nextPage: number | null;
  assets: { assetId: string; name: string; width: number; height: number; url: string; urlExpiresAt: string }[];
  videos: { videoId: number; title: string; duration: number }[];
};
export type RenderRequest = {
  versionId?: string;
  templateId?: string;
  title?: string;
  requestKey: string;
  changes: Design;
  variants?: { layout?: Layout; title?: Partial<Design["title"]>; division?: number }[];
};
export type Output = { versionId: string; assetId: string; design: Design };
export type Gallery = { projectId: string; outputs: Output[] };

export function photo(assetId: string): Photo {
  return { assetId, x: 50, y: 50, zoom: 1, saturation: 1, brightness: 1 };
}
export function emptyDesign(): Design {
  return {
    layout: "diagonal",
    a: photo(""),
    logo: null,
    divider: 9,
    division: 48,
    accent: "#ffce18",
    title: {
      text: "",
      badge: "",
      color: "#ffffff",
      outline: "#080e1a",
      font: "condensed",
      size: 144,
      depth: true,
      position: "bottom",
    },
  };
}
export function activeDesign(design: Design): Design {
  const clean = { ...design };
  for (const slot of slots.slice(counts[clean.layout])) delete clean[slot];
  return clean;
}
export function variantsFor(design: Design): RenderRequest["variants"] {
  if (counts[design.layout] === 2)
    return [design.layout, ...(["diagonal", "split", "inset"] as const).filter((l) => l !== design.layout)].map(
      (layout) => ({ layout }),
    );
  if (design.title.text || design.title.badge)
    return [design.title.position, ...["bottom", "middle", "top"].filter((p) => p !== design.title.position)].map(
      (position) => ({ title: { position } }),
    );
  if (design.layout === "grid")
    return [{}, { division: design.division === 35 ? 40 : 35 }, { division: design.division === 65 ? 60 : 65 }];
  return undefined;
}
