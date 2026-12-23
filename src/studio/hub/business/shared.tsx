import React from 'react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { hub } from '../../copy/hub';
import { common } from '../../copy/common';
import { hubBusiness } from '../../copy/hubBusiness';
import { plainApiError } from '../../../utils/plainApiError';
import { Badge, Button, buttonClass, ButtonLink, Notice, Select, type Tone } from '../../ui';
import { ResumeSaleButton } from '../passes/SaleControls';
import { screenWords, type SaleState, type SaleTone } from './businessFormat';
import type { SaleSubject } from './passActions';
import type { BusinessScope } from './useBusinessScope';

export { PeriodFilter } from './PeriodFilter';

/** Pass sales are switched off on the whole platform: every page that sells says so, with the server's reason. */
export const SalesOffNotice = ({ reason }: { reason: string | null }) => (
  <Notice tone="warning">{reason ? screenWords(reason) : hub.sales.off}</Notice>
);

const ALL = 'all';

/**
 * Which channel's numbers the page shows. Nothing to choose with one channel, so nothing is drawn;
 * an address that names a channel that is not theirs is answered by `ScopedError`.
 */
export function ChannelFilter({ scope, apiChannels }: { scope: BusinessScope; apiChannels?: ReadonlyArray<{ id: number; name: string }> }) {
  const { channels: own } = useChannelSelection();
  const channels = apiChannels ?? own;
  const { channelId } = scope.scope;
  if (channels.length < 2) return null;
  const known = channelId === null || channels.some((channel) => channel.id === channelId);
  return (
    <Select
      aria-label={hubBusiness.channel.label}
      value={channelId ?? ALL}
      onChange={(event) => scope.setChannel(event.target.value === ALL ? null : Number(event.target.value))}
      className="w-auto max-w-[14rem]"
    >
      <option value={ALL}>{hubBusiness.channel.all}</option>
      {channels.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}
      {!known && channelId !== null && <option value={channelId}>{hubBusiness.channel.unknown}</option>}
    </Select>
  );
}

const SALE_TONES: Record<SaleTone, Tone> = {
  on_sale: 'neutral',
  draft: 'neutral',
  publishing: 'neutral',
  stopped: 'neutral',
  failed: 'danger',
  blocked: 'warning',
};

/** Why a pass is not on sale, in two words. A pass on sale is the normal case: nothing is drawn. */
export const SaleBadge = ({ state }: { state: SaleState }) =>
  state.onSale ? null : <Badge tone={SALE_TONES[state.tone]}>{state.label}</Badge>;

/** What fixes a pass nobody can buy. Without the pass itself, its own pause is lifted on its page. */
export function SaleFix({ state, pass }: { state: SaleState; pass?: SaleSubject }) {
  const { fix } = state;
  if (!fix) return null;
  if (fix.kind === 'resume') {
    return pass
      ? <ResumeSaleButton pass={pass} label={fix.label} />
      : <ButtonLink size="sm" to={`/creator-hub/passes/${encodeURIComponent(fix.passId)}`}>{fix.label}</ButtonLink>;
  }
  return fix.external
    ? <a href={fix.href} className={buttonClass({ size: 'sm' })}>{fix.label}</a>
    : <ButtonLink size="sm" to={fix.href}>{fix.label}</ButtonLink>;
}

interface Problem { title: string; children?: React.ReactNode; action: { label: string; run: () => void } }

interface ScopedErrorProps {
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
  scope: BusinessScope;
  /** What is missing: "your customers". */
  what?: string;
}

/** A page that could not be read. When the address itself is wrong, the button changes it: trying again would not help. */
export function ScopedError({ error, onRetry, retrying, scope, what = hubBusiness.error.numbers }: ScopedErrorProps) {
  const { message, code } = plainApiError(error, hubBusiness.error.tryAgain);
  const problem: Problem =
    code === 'CHANNEL_NOT_FOUND' || code === 'INVALID_CHANNEL_ID'
      ? { title: hubBusiness.error.notYourChannel, action: { label: hubBusiness.channel.showAll, run: () => scope.setChannel(null) } }
      : code === 'INVALID_DATE' || code === 'INVALID_DATE_RANGE'
        ? { title: hubBusiness.error.badDates, children: message, action: { label: hubBusiness.period.showDefault, run: () => scope.setPreset('30d') } }
        : { title: hubBusiness.error.failed(what), children: message, action: { label: common.retry, run: onRetry } };
  return (
    <Notice tone="danger" title={problem.title} action={<Button size="sm" loading={retrying} onClick={problem.action.run}>{problem.action.label}</Button>}>
      {problem.children}
    </Notice>
  );
}

/** The last numbers are still on screen, and newer ones could not be read. */
export const StaleNotice = ({ onRetry, retrying }: { onRetry: () => void; retrying?: boolean }) => (
  <Notice tone="warning" title={hubBusiness.error.stale} action={<Button size="sm" loading={retrying} onClick={onRetry}>{common.retry}</Button>} />
);
