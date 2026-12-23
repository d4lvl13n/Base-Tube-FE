import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Channel } from '../../../types/channel';
import { hubChannels } from '../../copy/hubChannels';
import { toast } from '../../ui';
import { settingsOf } from './addresses';
import { keep, readKept } from './keptEdits';
import type { ChannelForm } from './useChannelForm';

const text = hubChannels.settings;

/** Keeps what is not saved when the page is left, and says so with a way back. */
export function useKeepEdits(channel: Channel, { edits, changed }: ChannelForm) {
  const navigate = useNavigate();
  useEffect(() => keep(channel.id, changed ? edits : null), [channel.id, changed, edits]);

  const back = useRef(() => {});
  back.current = () => {
    toast(text.left(channel.name), {
      id: `unsaved-${channel.id}`,
      duration: 8000,
      action: { label: text.goBack, onClick: () => navigate(settingsOf(channel.id)) },
    });
  };
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      // Asked a moment later: in development React takes a page down and up again at once.
      queueMicrotask(() => { if (!here.current && readKept(channel.id)) back.current(); });
    };
  }, [channel.id]);
}
