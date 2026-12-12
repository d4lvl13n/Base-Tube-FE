import React from "react";
import type { StudioAsset, StudioVersion } from "../../../../../types/thumbnailStudio";
import { studioVersionLabel } from "../../../../../utils/studioVersionLabel";
import { ThumbnailPreviewFigure, studioSecondary } from "./StudioControls";

/** Reuse the grid's refreshed assets. Size, theme and comparison never issue an operation. */
export function StudioComparison({
  versions, imageFor, portrait, title, channel, selectedId, busy, onKeep, onView,
  width, onWidth, light, onLight, exportSize, children,
}: {
  versions: StudioVersion[];
  imageFor: (version: StudioVersion) => { data?: StudioAsset; error: unknown };
  portrait: boolean;
  title: string;
  channel?: string;
  selectedId: string | null;
  busy: boolean;
  onKeep: (id: string) => void;
  onView: (id: string) => void;
  width: 160 | 320;
  onWidth: (value: 160 | 320) => void;
  light: boolean;
  onLight: (value: boolean) => void;
  exportSize: "original" | "youtube";
  children?: React.ReactNode;
}) {
  const pair = versions.length === 2 && versions[1].parentVersionId === versions[0].id;
  const preserved = pair ? versions[1].validation?.checks
    .filter(check => check.code.startsWith("preserve_"))
    .map(check => check.code.slice(9)) : undefined;
  const heading = pair ? "Compare before and after" : "Compare at YouTube size";
  return (
    <section aria-label={heading} className="min-w-0 max-w-full space-y-3 rounded-2xl border border-white/10 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="mr-auto text-base font-semibold">{heading} <span className="ml-1 text-xs font-normal text-zinc-400">Free</span></h2>
        <div role="group" aria-label="Preview size" className="flex rounded-lg bg-black/40 p-1">
          {([160, 320] as const).map(size => (
            <button type="button" key={size} aria-pressed={width === size} onClick={() => onWidth(size)}
              className={`rounded-md px-3 py-2 text-sm ${width === size ? "bg-white/10 text-orange-300" : "text-zinc-300"}`}>
              {size} px
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" checked={light} onChange={event => onLight(event.target.checked)} /> Light preview
        </label>
      </div>
      {preserved?.length ? <p className="text-sm text-zinc-300">Compare the original and the edit for changes to the {preserved.join(", ")}.</p> : null}
      <div role="group" aria-label="Thumbnail versions" tabIndex={0}
        className="flex max-w-full snap-x gap-3 overflow-x-auto pb-2 focus-visible:outline-orange-400">
        {versions.map((version, index) => {
          const image = imageFor(version);
          const selected = selectedId === version.id;
          const label = pair ? (index ? "After" : "Before") : `${index + 1}. ${studioVersionLabel(version)}`;
          return (
            <article key={version.id} aria-label={label} style={{ width }} className="flex shrink-0 snap-start flex-col gap-2">
              <button type="button" className="truncate text-left text-xs text-zinc-300 underline underline-offset-2"
                aria-label={`Open ${label} to refine`} title={studioVersionLabel(version)} onClick={() => onView(version.id)}>
                {label}{selected && <span className="text-emerald-300"> · Selected</span>}
              </button>
              <ThumbnailPreviewFigure image={image.data || null} unavailable={Boolean(image.error)} portrait={portrait}
                title={title} channel={channel} width={width} light={light} exportSize={exportSize} feed />
              {pair && <button type="button" className={`${studioSecondary} mt-auto text-sm`} disabled={busy || selected}
                aria-pressed={selected} onClick={() => onKeep(version.id)}>
                {index ? "Keep new version" : "Keep original"}
              </button>}
            </article>
          );
        })}
      </div>
      {children}
    </section>
  );
}
