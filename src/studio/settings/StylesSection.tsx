import React from 'react';
import { useUrlState } from '../useUrlState';
import { ChannelStyles } from './ChannelStyles';
import { SavedLooks } from './SavedLooks';

/** The open channel style lives in the address: `?profile=<id>`, or `?profile=new`. */
export function StylesSection() {
  const [open, setOpen] = useUrlState<string>('profile', '');
  return (
    <ChannelStyles open={open || null} onOpenChange={(next) => setOpen(next ?? '', { push: Boolean(next) })}><SavedLooks /></ChannelStyles>
  );
}
