import { ChannelApiError } from '../../../api/channel';
import { hubChannels } from '../../copy/hubChannels';
import type { ChannelField } from './channelForm';

/** Why the server refused a channel, in our words, and the field to correct if there is one. */
export function channelRefusal(reason: unknown, failed: string): { field?: ChannelField; message: string } {
  if (!(reason instanceof ChannelApiError)) return { message: failed };
  const message = hubChannels.refused[reason.code ?? ''] ?? failed;
  return { message, field: reason.field && reason.field !== 'submit' && message !== failed ? reason.field : undefined };
}
