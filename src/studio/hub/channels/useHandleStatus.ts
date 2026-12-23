import { useChannelHandleCheck } from '../../../hooks/useChannelHandleCheck';
import { handleValidation } from '../../../types/channel';
import { stripHandleSuffix } from '../../../utils/handleUtils';

/** `kept`: the channel's own handle, not changed. `unchecked`: the check failed; the server decides on saving. */
export type HandleStatus = 'kept' | 'short' | 'checking' | 'free' | 'taken' | 'unchecked';

/** Whether a handle can be used. The answer is always about the handle on screen, never the one before it. */
export function useHandleStatus(typed: string, saved: string): HandleStatus {
  // "nina_" is on its way to "nina_bold": the server would drop the last underscore.
  const handle = typed.replace(/_$/, '');
  const short = handle.length < handleValidation.minLength;
  const kept = Boolean(saved) && typed === saved;
  const { isAvailable, formattedHandle, error, isChecking } = useChannelHandleCheck(handle, { enabled: !short && !kept });
  if (kept) return 'kept';
  if (short) return 'short';
  if (handleValidation.reservedHandles.includes(handle)) return 'taken';
  if (isChecking) return 'checking';
  if (formattedHandle && stripHandleSuffix(formattedHandle) === handle) return isAvailable ? 'free' : 'taken';
  return error && isAvailable === null ? 'unchecked' : 'checking';
}
