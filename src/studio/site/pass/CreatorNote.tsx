import React, { useState } from 'react';
import { EllipsisVertical, Flag } from 'lucide-react';
import { passSpaceApi } from '../../../api/passSpace';
import type { Pass } from '../../../types/pass';
import type { SpaceNote } from '../../../types/passSpace';
import { pass as copy } from '../../copy/pass';
import { timeAgo } from '../../time';
import { Avatar, IconButton, Menu, MenuItem } from '../../ui';
import { faceOf } from '../video';
import { linkify } from '../watch/Description';
import { ReportDialog } from '../watch/ReportDialog';
import { channelOf } from './PassStage';

const words = copy.note;
const HTTPS = /https:\/\/[^\s<>]+/gi;

/** What the creator says to the people who hold the pass, before anything else. */
export function CreatorNote({ pass, note, own }: { pass: Pass; note: SpaceNote; /** The creator is reading their own note. */ own: boolean }) {
  const [reporting, setReporting] = useState(false);
  const maker = channelOf(pass);
  const name = maker?.name ?? '';
  return (
    <section className="flex gap-4">
      <Avatar src={maker && faceOf(maker)} name={name} className="size-10 text-title" />
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-baseline gap-x-2.5 text-ui-sm">
          <h2 className="font-medium text-st-fg">{name || copy.discussion.creator}</h2>
          <span className="text-st-fg-3">{words.updated(timeAgo(note.updatedAt))}</span>
        </header>
        <p className="mt-1 whitespace-pre-wrap break-words text-title text-st-fg">{linkify(note.body, 'noopener nofollow ugc', HTTPS)}</p>
      </div>
      {!own && (
        <>
          <Menu label={words.actions} trigger={<IconButton size="sm" label={words.actions} tooltip={false} className="-mt-1.5"><EllipsisVertical aria-hidden="true" /></IconButton>}>
            <MenuItem icon={<Flag aria-hidden="true" />} onSelect={() => setReporting(true)}>{words.report}</MenuItem>
          </Menu>
          <ReportDialog open={reporting} onOpenChange={setReporting} subject="note" onSend={(reason) => passSpaceApi.reportNote(pass.id, reason)} />
        </>
      )}
    </section>
  );
}
