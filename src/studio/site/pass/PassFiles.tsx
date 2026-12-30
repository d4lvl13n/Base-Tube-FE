import React, { useState } from 'react';
import { ArrowDownToLine, EllipsisVertical, ExternalLink, Flag, Lock } from 'lucide-react';
import { passSpaceApi, passSpaceErrorCode, passSpaceErrorText } from '../../../api/passSpace';
import { useOpenPassFile } from '../../../hooks/usePassSpace';
import type { PublicPassFile, SpaceFile } from '../../../types/passSpace';
import { common } from '../../copy/common';
import { pass as copy } from '../../copy/pass';
import { fileSize } from '../../fileSize';
import { Badge, Button, IconButton, Menu, MenuItem, Spinner, toast } from '../../ui';
import { ReportDialog } from '../watch/ReportDialog';
import { download, follow, isSafe, openInTab, waitingTab } from './openFile';

const words = copy.files;
/** More than this is folded behind "Show more". */
const SHOWN = 6;

/** The files of the video on the stage first; the others keep the creator's order. */
export const filesFor = (files: readonly SpaceFile[], videoId: string): SpaceFile[] =>
  [...files.filter((file) => file.videoId === videoId), ...files.filter((file) => file.videoId !== videoId)];

export interface PassFilesProps {
  passId: string;
  files: readonly SpaceFile[];
  /** The video on the stage. */
  videoId: string;
  /** The name of another video a file goes with. */
  titleOf: (videoId: string) => string | undefined;
  /** The creator does not report their own files. */
  own: boolean;
}

/** What a holder takes away. A press downloads a file, or opens a link in a new tab. */
export function PassFiles({ passId, files, videoId, titleOf, own }: PassFilesProps) {
  const [all, setAll] = useState(false);
  const [reported, setReported] = useState<SpaceFile | null>(null);
  const list = filesFor(files, videoId);
  return (
    <>
      <ul className="-mx-3">
        {(all ? list : list.slice(0, SHOWN)).map((file) => (
          <FileLine key={file.id} passId={passId} file={file} under={file.videoId && file.videoId !== videoId ? titleOf(file.videoId) : undefined} onReport={own ? undefined : () => setReported(file)} />
        ))}
      </ul>
      {list.length > SHOWN && <Button size="sm" variant="ghost" aria-expanded={all} onClick={() => setAll(!all)} className="mt-1">{all ? common.showLess : common.showMore}</Button>}
      <ReportDialog open={reported !== null} onOpenChange={(open) => { if (!open) setReported(null); }} subject="file" onSend={(reason) => passSpaceApi.reportFile(passId, reported!.id, reason)} />
    </>
  );
}

function FileLine({ passId, file, under, onReport }: { passId: string; file: SpaceFile; under?: string; onReport?: () => void }) {
  const { mutateAsync, isPending } = useOpenPassFile(passId);
  const { id, kind, name, description, extension, sizeBytes, isNew } = file;
  const link = kind === 'link';

  const take = async () => {
    if (isPending) return;
    const tab = link ? waitingTab() : null;
    try {
      const opened = await mutateAsync(id);
      if (!isSafe(opened)) throw new Error('Unexpected address');
      if (opened.kind === 'file') { tab?.close(); download(opened); }
      else if (tab && !tab.closed) follow(tab, opened);
      else toast.error(words.blocked, { action: { label: common.open, onClick: () => openInTab(opened) } });
    } catch (failure) {
      tab?.close();
      const code = passSpaceErrorCode(failure);
      toast.error(code === 'FILE_NOT_FOUND' ? words.gone(name) : (code === 'RATE_LIMITED' && passSpaceErrorText(failure)) || words.failed(name));
    }
  };

  const Icon = link ? ExternalLink : ArrowDownToLine;
  const size = sizeBytes !== null && fileSize(sizeBytes);
  const label = [link ? words.openLink(name) : words.download(name), description, isNew && copy.watch.fresh, extension?.toUpperCase(), size].filter(Boolean).join(', ');
  return (
    <li className="flex items-center gap-1">
      <button type="button" aria-label={label} aria-busy={isPending || undefined} onClick={() => void take()} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-left text-ui transition-colors duration-150 hover:bg-st-fill">
        <span className="grid size-5 shrink-0 place-items-center text-st-fg-2">{isPending ? <Spinner className="size-4" /> : <Icon aria-hidden="true" className="size-[1.125rem]" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-st-fg">{name}</span>
          {description && <span className="mt-0.5 block break-words text-ui-sm text-st-fg-2">{description}</span>}
          {under && <span className="mt-0.5 block truncate text-ui-sm text-st-fg-2">{under}</span>}
        </span>
        {isNew && <Badge>{copy.watch.fresh}</Badge>}
        <Kind extension={extension} size={sizeBytes} />
      </button>
      {onReport && (
        <Menu label={words.actions(name)} trigger={<IconButton size="sm" label={words.actions(name)} tooltip={false}><EllipsisVertical aria-hidden="true" /></IconButton>}>
          <MenuItem icon={<Flag aria-hidden="true" />} onSelect={onReport}>{words.report}</MenuItem>
        </Menu>
      )}
    </li>
  );
}

/** What comes with the videos, on the sale page: the title and the words of the creator, never the name of a file nor an address. */
export function IncludedFiles({ files, owned }: { files: readonly PublicPassFile[]; owned: boolean }) {
  return (
    <ul className="grid gap-x-16 lg:grid-cols-2">
      {files.map(({ name, description, extension, size_bytes: size }, index) => (
        <li key={index} className="flex items-start gap-3 py-2.5 text-ui">
          {!owned && <Lock role="img" aria-label={copy.sale.locked} className="mt-0.5 size-4 shrink-0 text-st-fg-3" />}
          <div className="min-w-0 flex-1">
            <p className="break-words font-medium text-st-fg">{name}</p>
            {description && <p className="mt-0.5 break-words text-st-fg-2">{description}</p>}
          </div>
          <Kind extension={extension} size={size} />
        </li>
      ))}
    </ul>
  );
}

/** "PDF 12 MB". Nothing for a link. */
const Kind = ({ extension, size }: { extension: string | null; size: number | null }) =>
  size === null ? null : <span className="flex shrink-0 gap-2 text-ui-sm tabular-nums text-st-fg-2">{extension && <span>{extension.toUpperCase()}</span>}<span>{fileSize(size)}</span></span>;
