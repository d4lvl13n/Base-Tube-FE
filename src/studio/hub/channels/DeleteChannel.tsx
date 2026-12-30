import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { deleteChannel } from '../../../api/channel';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { Button, ConfirmDialog, toast } from '../../ui';
import { hubError } from '../hubError';
import { PASSES_OPEN } from '../nav';
import { CHANNELS } from './addresses';
import { dropChannel } from './channelCache';
import { keep } from './keptEdits';

const text = hubChannels.remove;
const alreadyGone = (reason: unknown) => (reason as { response?: { status?: number } })?.response?.status === 404;

/** Deletes a channel and all it holds, once its name is typed. */
export function DeleteChannel({ channel }: { channel: Channel }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const name = channel.name.trim();

  const remove = async () => {
    await deleteChannel(String(channel.id)).catch((reason) => { if (!alreadyGone(reason)) throw reason; });
    keep(channel.id, null);
    dropChannel(client, channel);
    toast.success(text.done(name));
    navigate(CHANNELS, { replace: true });
  };

  return (
    <>
      <Button variant="danger" onClick={() => setAsking(true)}>{text.action}</Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={text.title(name)}
        description={PASSES_OPEN ? `${text.body} ${text.passes}` : text.body}
        type={{ label: text.type(name), word: name }}
        action={text.action}
        onConfirm={remove}
        failed={(reason) => hubError(reason, text.failed)}
      />
    </>
  );
}
