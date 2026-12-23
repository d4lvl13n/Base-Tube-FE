import type { ChannelEdits } from './channelForm';

/**
 * What was typed in a channel's settings and not saved. It outlives the page, so a click on the
 * menu or Back loses nothing; closing the tab asks first. It holds files, so it stays in memory.
 */
const kept = new Map<number, ChannelEdits>();

const ask = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };

export const readKept = (channelId: number): ChannelEdits | undefined => kept.get(channelId);

export function keep(channelId: number, edits: ChannelEdits | null): void {
  if (edits && Object.keys(edits).length) kept.set(channelId, edits);
  else kept.delete(channelId);
  if (kept.size) window.addEventListener('beforeunload', ask);
  else window.removeEventListener('beforeunload', ask);
}
