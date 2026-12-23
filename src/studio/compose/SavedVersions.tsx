import React from 'react';
import { compose } from '../copy/compose';
import { Thumb } from '../ui';
import type { Composition } from './useComposition';

/** The versions just saved together, side by side. Pressing one opens it on the canvas. */
export function SavedVersions({ composition }: { composition: Composition }) {
  const { gallery, version, open, mediaOf, busy } = composition;
  if (!gallery || gallery.outputs.length < 2) return null;
  return (
    <section aria-label={compose.versions} className="st-rise mx-auto grid w-full max-w-xl grid-cols-3 gap-3 pt-2">
      {gallery.outputs.map((output, index) => (
        <button
          key={output.versionId}
          type="button"
          aria-pressed={version === output.versionId}
          disabled={Boolean(busy)}
          onClick={() => open(output)}
          className="group rounded-lg text-ui-xs font-medium text-st-fg-2 transition-colors duration-150 hover:text-st-fg aria-pressed:text-st-fg"
        >
          <Thumb src={mediaOf(output.assetId).url} alt="" className="mb-1.5 outline-offset-2 group-aria-pressed:outline group-aria-pressed:outline-2 group-aria-pressed:outline-st-fg" />
          {compose.version(index)}
        </button>
      ))}
    </section>
  );
}
