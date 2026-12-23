import React from 'react';
import { ChevronsUpDown, Plus, RotateCw } from 'lucide-react';
import { useChannelSelection } from '../../contexts/ChannelSelectionContext';
import { hub } from '../copy/hub';
import { useSession } from '../shell/useSession';
import { Avatar, Button, ButtonLink, buttonClass, IconButton, Menu, MenuChoices, MenuLink, MenuSeparator, Skeleton, Tooltip } from '../ui';
import { CREATE_CHANNEL } from './nav';

/** Which channel every page is about, and the way to another one. A visitor has none: nothing is drawn. */
export function ChannelSwitcher({ rail = false }: { rail?: boolean }) {
  const session = useSession();
  const { channels, selectedChannel, selectedChannelId, setSelectedChannelId, isLoading, isError, retry } = useChannelSelection();
  if (session === 'visitor') return null;
  // A channel is being chosen as long as there are channels and none is selected.
  if (session === 'loading' || isLoading || (channels.length > 0 && !selectedChannel)) return <Skeleton className={rail ? 'size-9 rounded-full' : 'h-9 w-full coarse:h-11'} />;
  if (isError && !selectedChannel) {
    return rail
      ? <IconButton label={hub.channel.reload} side="right" onClick={retry}><RotateCw aria-hidden="true" /></IconButton>
      : <Button variant="ghost" block className="justify-start px-2.5" onClick={retry}><RotateCw aria-hidden="true" />{hub.channel.reload}</Button>;
  }
  if (!selectedChannel) {
    return rail
      ? <Tooltip label={hub.createChannel} side="right"><ButtonLink to={CREATE_CHANNEL} aria-label={hub.createChannel} className="w-9 px-0 coarse:w-11"><Plus aria-hidden="true" /></ButtonLink></Tooltip>
      : <ButtonLink to={CREATE_CHANNEL} block><Plus aria-hidden="true" />{hub.createChannel}</ButtonLink>;
  }

  const { name, channel_image_url: image } = selectedChannel;
  const options = channels.map((channel) => ({
    value: String(channel.id),
    label: <span className="flex items-center gap-2.5"><Avatar src={channel.channel_image_url} name={channel.name} className="size-5" /><span className="truncate">{channel.name}</span></span>,
  }));
  return (
    <Menu
      label={hub.channel.switch}
      side={rail ? 'right' : 'bottom'}
      align="start"
      className={rail ? undefined : 'min-w-[calc(var(--st-sidebar)-1.25rem)] max-w-[calc(100vw-1.5rem)]'}
      trigger={rail ? (
        <button type="button" aria-label={hub.channel.current(name)} className="grid size-9 place-items-center rounded-full transition-transform duration-150 ease-st-out active:scale-95 coarse:size-11">
          <Avatar src={image} name={name} />
        </button>
      ) : (
        <button type="button" aria-label={hub.channel.current(name)} className={buttonClass({ variant: 'ghost', block: true }, 'min-w-0 justify-start gap-2.5 px-2 text-st-fg active:scale-100')}>
          <Avatar src={image} name={name} className="size-6" />
          <span className="min-w-0 flex-1 truncate text-left text-ui-sm">{name}</span>
          <ChevronsUpDown aria-hidden="true" className="!size-3.5 text-st-fg-3" />
        </button>
      )}
    >
      <MenuChoices value={selectedChannelId} onChange={setSelectedChannelId} options={options} />
      <MenuSeparator />
      <MenuLink to={CREATE_CHANNEL} icon={<Plus aria-hidden="true" />}>{hub.createChannel}</MenuLink>
    </Menu>
  );
}

/** Videos need a channel to go to: without one, the way to add them is not shown. */
export const useHasChannel = () => useChannelSelection().channels.length > 0;
