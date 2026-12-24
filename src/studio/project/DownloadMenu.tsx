import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Download } from 'lucide-react';
import { studioDownloadErrorMessage, studioExportChoiceLabel, studioSuggestedExport } from '../../api/studioErrors';
import { project as text } from '../copy/project';
import { Labelled } from '../brief/StyleFields';
import { useDownload } from '../library/useDownload';
import { Tip } from '../tips/Tip';
import type { StudioVersion } from '../../types/thumbnailStudio';
import { Button, IconButton, Notice, Popover, Segmented, Thumb } from '../ui';
import { useWorkspace } from './useWorkspace';
import { shapeOf } from './versions';

/** Download, joined to the choice of file and size. With several thumbnails and none open, it asks which one. A refusal says which file would work. */
export function DownloadMenu() {
  const { current, target, data, versions, download, downloadChoice, setDownloadChoice } = useWorkspace();
  const { status, failure, start } = useDownload();
  const suggested = studioSuggestedExport(failure);
  const [choosing, setChoosing] = useState(false);
  /** Taken from the choice, with no thumbnail open: the one another file is offered for. */
  const [picked, setPicked] = useState<StudioVersion>();
  /** Something was downloaded here: YouTube can test it against another one, 16:9 only. */
  const [taken, setTaken] = useState(false);
  useEffect(() => { if (status === 'done') setTaken(true); }, [status]);
  if (!current) return null;
  const version = target ?? picked;
  // Once a thumbnail is kept, taking it is what is left to do.
  const variant = target && target.id === data.selectedVersionId ? 'solid' : 'secondary';
  const take = (from: StudioVersion | undefined, choice?: typeof downloadChoice) => { if (from) void start(() => download(from, choice)); };
  const button = (
    <Button variant={variant} loading={status === 'busy'} onClick={target ? () => take(target) : undefined} className="rounded-r-none">
      {status === 'done' ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
      <span className="max-xl:sr-only">{status === 'done' ? text.download.done : text.download.button}</span>
    </Button>
  );
  return (
    <Tip id="test" when={taken && versions.length > 1 && shapeOf(current) === 'landscape'} className="relative flex">
      {target ? button : (
        <Popover label={text.download.which} align="end" open={choosing} onOpenChange={setChoosing} trigger={button} className="w-80 space-y-3">
          <p className="text-ui-sm font-medium text-st-fg">{text.download.which}</p>
          <Choices onChoose={(chosen) => { setChoosing(false); setPicked(chosen); take(chosen); }} />
        </Popover>
      )}
      <Popover
        label={text.download.options}
        align="end"
        className="w-72 space-y-4"
        trigger={<IconButton label={text.download.options} variant={variant} className="w-8 rounded-l-none border-l border-st-shell/40 coarse:w-11"><ChevronDown aria-hidden="true" /></IconButton>}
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
          <Notice tone="danger" action={suggested && <Button size="sm" onClick={() => take(version, suggested)}>{text.download.instead(studioExportChoiceLabel(suggested))}</Button>}>
            {studioDownloadErrorMessage(failure)}
          </Notice>
        </div>
      )}
    </Tip>
  );
}

/** The thumbnails as they stand on the page. */
function Choices({ onChoose }: { onChoose: (version: StudioVersion) => void }) {
  const { ordered, history, nameOf } = useWorkspace();
  return (
    <ul className="grid grid-cols-2 gap-2">
      {ordered.map((version) => (
        <li key={version.id}>
          <button type="button" onClick={() => onChoose(version)} className="group relative block w-full rounded-lg">
            <Thumb src={history.image(version).src} alt={nameOf(version)} shape={shapeOf(version)} className="rounded-lg" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg ring-inset transition-shadow duration-150 group-hover:ring-2 group-hover:ring-white/50" />
          </button>
        </li>
      ))}
    </ul>
  );
}
