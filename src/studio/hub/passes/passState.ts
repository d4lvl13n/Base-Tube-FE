import type { Pass } from '../../../types/pass';
import type { PassSummary } from '../../../types/creatorBusiness';
import { hubPasses } from '../../copy/hubPasses';
import { saleState, type SaleState, type SaleTone } from '../business/businessFormat';

const words = hubPasses.states;

const plain = (label: string, tone: SaleTone, reason: string | null = null): SaleState =>
  ({ label, tone, onSale: tone === 'on_sale', reason, basetubeReason: null, fix: null });

/** Read from the pass itself. `sale_active` is in the answer but not on the type; the code says the same. */
function ownState(pass: Pass): SaleState {
  if (pass.publish_status === 'draft') return plain(words.draft, 'draft');
  if (pass.publish_status === 'publishing') return plain(words.publishing, 'publishing');
  if (pass.publish_status === 'publish_failed') return plain(words.failed, 'failed');
  const reason = pass.purchase_block_reason ?? null;
  const paused = (pass as Pass & { sale_active?: boolean }).sale_active === false || pass.purchase_block_reason_code === 'PASS_SALE_INACTIVE';
  if (paused) return plain(words.paused, 'stopped', reason);
  return pass.can_purchase === false ? plain(words.blocked, 'blocked', reason) : plain(words.onSale, 'on_sale');
}

/**
 * Can somebody buy this pass now, and if not, why and what fixes it. The business figures know best;
 * without them the pass's own fields still tell a draft and a pause.
 */
export const passState = (pass: Pass, summary?: PassSummary): SaleState =>
  summary ? saleState(summary, { videoCount: pass.videos?.length ?? 0 }) : ownState(pass);
