import React from 'react';
import { Check, ChevronDown, Download } from 'lucide-react';
import { studioDownloadErrorMessage, studioExportChoiceLabel, studioSuggestedExport } from '../../api/studioErrors';
import { project as text } from '../copy/project';
import { Labelled } from '../brief/StyleFields';
import { useDownload } from '../library/useDownload';
import { Button, IconButton, Notice, Popover, Segmented } from '../ui';
import { useWorkspace } from './useWorkspace';

/** Download, joined to the choice of file and size. A refusal says which file would work. */
export function DownloadMenu() {
  const { current, target, data, download, downloadChoice, setDownloadChoice } = useWorkspace();
  const { status, failure, start } = useDownload();
  const suggested = studioSuggestedExport(failure);
  if (!current) return null;
  // Once a thumbnail is kept, taking it is what is left to do.
  const variant = target && target.id === data.selectedVersionId ? 'solid' : 'secondary';
  const take = (choice?: typeof downloadChoice) => { if (target) void start(() => download(target, choice)); };
  return (
    <div className="relative flex">
      <Button variant={variant} loading={status === 'busy'} disabled={!target} onClick={() => take()} className="rounded-r-none">
        {status === 'done' ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
        <span className="max-xl:sr-only">{status === 'done' ? text.download.done : text.download.button}</span>
      </Button>
      <Popover
        label={text.download.options}
        align="end"
        className="w-72 space-y-4"
        trigger={<IconButton label={text.download.options} variant={variant} disabled={!target} className="w-8 rounded-l-none border-l border-st-shell/40 coarse:w-11"><ChevronDown aria-hidden="true" /></IconButton>}
      >
        <Labelled label={text.download.format}>
          <Segmented block label={text.download.format} value={downloadChoice.format} onChange={(format) => setDownloadChoice({ ...downloadChoice, format })} options={(['png', 'jpeg'] as const).map((value) => ({ value, label: text.download.formats[value] }))} />
        </Labelled>
        <Labelled label={text.download.size}>
          <Segmented block label={text.download.size} value={downloadChoice.size} onChange={(size) => setDownloadChoice({ ...downloadChoice, size })} options={(['original', 'youtube'] as const).map((value) => ({ value, label: text.download.sizes[value] }))} />
        </Labelled>
      </Popover>
      {Boolean(failure) && (
        <div className="absolute right-0 top-full z-st-bar mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl bg-st-overlay shadow-st-float">
          <Notice tone="danger" action={suggested && <Button size="sm" onClick={() => take(suggested)}>{text.download.instead(studioExportChoiceLabel(suggested))}</Button>}>
            {studioDownloadErrorMessage(failure)}
          </Notice>
        </div>
      )}
    </div>
  );
}
