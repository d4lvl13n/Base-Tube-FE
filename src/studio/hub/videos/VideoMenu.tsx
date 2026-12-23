import React from 'react';
import { ExternalLink, Eye, EyeOff, Link2, MoreHorizontal, RotateCw, SquarePen, Trash2 } from 'lucide-react';
import { hubVideos } from '../../copy/hubVideos';
import { IconButton, Menu, MenuItem, MenuLink, MenuSeparator } from '../../ui';
import type { HubVideo } from './types';
import { titleOf, type VideoActions } from './useVideoActions';
import { isPlayable } from './videoFormat';
import { draftOf, isDraft, watchPage } from './videoLinks';

const words = hubVideos.list;

export interface VideoMenuProps {
  video: HubVideo;
  /** The row has no room for its main control: it is here. */
  phone: boolean;
  actions: VideoActions;
  onDelete: (videos: readonly HubVideo[]) => void;
}

/** The other things to do with a video, from its row. */
export function VideoMenu({ video, phone, actions, onDelete }: VideoMenuProps) {
  const name = words.menu(titleOf(video));
  const playable = isPlayable(video.status);
  const draft = isDraft(video) ? draftOf(video) : null;
  return (
    <Menu
      label={name}
      trigger={<IconButton label={name} tooltip={false} size="sm" className="z-10"><MoreHorizontal aria-hidden="true" /></IconButton>}
    >
      {phone && !draft && video.is_public && <MenuItem icon={<EyeOff aria-hidden="true" />} onSelect={() => void actions.setPublic(video, false)}>{words.makePrivate}</MenuItem>}
      {phone && !draft && !video.is_public && playable && <MenuItem icon={<Eye aria-hidden="true" />} onSelect={() => void actions.setPublic(video, true)}>{words.makePublic}</MenuItem>}
      {phone && draft && <MenuLink to={draft} icon={<SquarePen aria-hidden="true" />}>{words.openDraft}</MenuLink>}
      {video.status === 'failed' && <MenuItem icon={<RotateCw aria-hidden="true" />} onSelect={() => void actions.retry(video)}>{words.retryProcessing}</MenuItem>}
      {playable && <MenuItem icon={<ExternalLink aria-hidden="true" />} onSelect={() => window.open(watchPage(video.id), '_blank', 'noopener')}>{words.view}</MenuItem>}
      <MenuItem icon={<Link2 aria-hidden="true" />} onSelect={() => void actions.copyLink(video)}>{words.copyLink}</MenuItem>
      <MenuSeparator />
      <MenuItem icon={<Trash2 aria-hidden="true" />} tone="danger" onSelect={() => onDelete([video])}>{words.deleteVideo}</MenuItem>
    </Menu>
  );
}
