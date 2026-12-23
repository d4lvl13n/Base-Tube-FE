import React from 'react';
import { ExternalLink } from 'lucide-react';
import { plan as copy } from '../../copy/plan';
import { buttonClass, ImageField } from '../../ui';
import type { AnalyticsImport } from './useAnalyticsImport';

const words = copy.import;

/** Where to get the file, then the file. Choosing it goes on at once. */
export function FileStep({ flow }: { flow: AnalyticsImport }) {
  return (
    <div className="space-y-5">
      {/* The wrong report is what fails most often, and nothing can repair it afterwards. */}
      <ol className="list-decimal space-y-1.5 pl-5 text-ui text-st-fg marker:text-st-fg-3">
        {words.export.map((line) => <li key={line} className="pl-1.5">{line}</li>)}
      </ol>
      <a href="https://studio.youtube.com" target="_blank" rel="noopener noreferrer" className={buttonClass({ size: 'sm' })}>
        {words.openStudio}<ExternalLink aria-hidden="true" />
      </a>
      <ImageField
        kind="file"
        label={words.file}
        info={words.privacy}
        action={flow.busy ? words.reading : words.chooseFile}
        removeLabel={words.removeFile}
        accept=".csv,text/csv"
        busy={flow.busy}
        error={flow.error}
        onFile={flow.chooseFile}
      />
    </div>
  );
}
