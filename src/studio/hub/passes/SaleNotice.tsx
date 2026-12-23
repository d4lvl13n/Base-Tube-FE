import React from 'react';
import type { PassSummary } from '../../../types/creatorBusiness';
import { hubPasses } from '../../copy/hubPasses';
import { Notice, type NoticeProps } from '../../ui';
import { screenWords, type SaleState, type SaleTone } from '../business/businessFormat';
import { SaleFix } from '../business/shared';

const TONES: Record<SaleTone, NoticeProps['tone']> = { on_sale: 'info', draft: 'info', publishing: 'info', stopped: 'info', failed: 'danger', blocked: 'warning' };

/** Why nobody can buy this pass now, and what fixes it. Resuming and publishing have their button at the top of the page. */
export function SaleNotice({ state, pass }: { state: SaleState; pass?: PassSummary }) {
  if (state.onSale) return null;
  const shown = state.fix?.kind === 'link' && state.tone !== 'draft' && state.tone !== 'failed';
  return (
    <Notice tone={TONES[state.tone]} title={state.label} action={shown && <SaleFix state={state} pass={pass} />}>
      {(state.reason || state.basetubeReason) && (
        <>
          {state.reason && <p>{screenWords(state.reason)}</p>}
          {state.basetubeReason && <p>{hubPasses.page.basetubeSays(state.basetubeReason)}</p>}
        </>
      )}
    </Notice>
  );
}
