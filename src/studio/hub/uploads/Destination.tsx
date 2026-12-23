import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { hubUploads } from '../../copy/hubUploads';
import { Avatar, buttonClass, Menu, MenuChoices } from '../../ui';

const text = hubUploads.add;

/** Which channel the next videos go to. With one channel there is nothing to choose. A draft keeps its own. */
export function Destination({ className }: { className?: string }) {
  const { channels, selectedChannel, selectedChannelId, setSelectedChannelId } = useChannelSelection();
  if (channels.length < 2 || !selectedChannel) return null;
  return (
    <Menu
      label={text.changeChannel}
      align="center"
      trigger={
        <button type="button" className={buttonClass({ variant: 'ghost', size: 'sm' }, `min-w-0 max-w-full shrink ${className ?? ''}`)}>
          <span className="min-w-0 truncate">{text.channel(selectedChannel.name)}</span>
          <ChevronDown aria-hidden="true" />
        </button>
      }
    >
      <MenuChoices
        value={selectedChannelId}
        onChange={setSelectedChannelId}
        options={channels.map(({ id, name, channel_image_url: image }) => ({
          value: String(id),
          label: <span className="flex items-center gap-2.5"><Avatar src={image} name={name} className="size-5" /><span className="truncate">{name}</span></span>,
        }))}
      />
    </Menu>
  );
}
