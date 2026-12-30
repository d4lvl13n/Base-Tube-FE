import type {
  OnchainPurchaseStatus,
  OnchainPurchaseStatusData,
  OnchainPurchaseStatusResponse,
  PendingPurchase,
} from '../types/onchainPass';

export const ACCESS_GRANTING_PURCHASE_STATUSES: OnchainPurchaseStatus[] = [
  'pending',
  'minting',
  'claimed',
  'minted',
  'claiming',
  'completed',
];

export const TERMINAL_PURCHASE_STATUSES: OnchainPurchaseStatus[] = [
  'claimed',
  'minted',
  'completed',
  'failed',
  'expired',
  'refunded',
  'disputed',
];

export const NEGATIVE_PURCHASE_STATUSES: OnchainPurchaseStatus[] = [
  'failed',
  'expired',
  'refunded',
  'disputed',
];

export const CLAIM_IN_PROGRESS_STATUSES: OnchainPurchaseStatus[] = [
  'minting',
  'claiming',
];

export function hasPurchaseEntitlement(status?: string | null): boolean {
  return Boolean(status && ACCESS_GRANTING_PURCHASE_STATUSES.includes(status as OnchainPurchaseStatus));
}

export function isPurchaseTerminal(status?: string | null): boolean {
  return Boolean(status && TERMINAL_PURCHASE_STATUSES.includes(status as OnchainPurchaseStatus));
}

export function isNegativePurchaseStatus(status?: string | null): boolean {
  return Boolean(status && NEGATIVE_PURCHASE_STATUSES.includes(status as OnchainPurchaseStatus));
}

export function normalizePurchaseStatusResponse(raw: any): OnchainPurchaseStatusResponse {
  if (raw?.success && raw?.data) {
    return raw as OnchainPurchaseStatusResponse;
  }

  const payload = raw?.data && raw?.status == null ? raw.data : raw;
  const pass = payload?.pass
    ? {
        id: payload.pass.id,
        title: payload.pass.title,
        description: payload.pass.description ?? null,
        supplyCap: payload.pass.supplyCap ?? payload.pass.supply_cap ?? null,
        // The API now sends the public `soldCount`; internal minted/reserved
        // counters are no longer exposed. Old field names kept as fallback.
        mintedCount: Number(
          payload.pass.soldCount ?? payload.pass.mintedCount ?? payload.pass.minted_count ?? 0
        ),
        reservedCount: Number(payload.pass.reservedCount ?? payload.pass.reserved_count ?? 0),
      }
    : null;

  const data: OnchainPurchaseStatusData = {
    status: payload?.status,
    purchaseId: payload?.purchaseId ?? payload?.purchase_id ?? '',
    passId: payload?.passId ?? payload?.pass_id ?? '',
    priceCents: Number(payload?.priceCents ?? payload?.price_cents ?? 0),
    currency: payload?.currency ?? 'EUR',
    paymentType: payload?.paymentType ?? payload?.payment_type ?? 'stripe',
    vaultDelivery: payload?.vaultDelivery === true,
    stripePaymentId: payload?.stripePaymentId ?? payload?.stripe_payment_id ?? null,
    paymentHash: payload?.paymentHash ?? payload?.payment_hash ?? null,
    txHash: payload?.txHash ?? payload?.tx_hash ?? null,
    mintTxHash: payload?.mintTxHash ?? payload?.mint_tx_hash ?? null,
    claimTxHash: payload?.claimTxHash ?? payload?.claim_tx_hash ?? null,
    mintTxUrl: payload?.mintTxUrl ?? payload?.mint_tx_url ?? null,
    claimTxUrl: payload?.claimTxUrl ?? payload?.claim_tx_url ?? null,
    ownerAddress: payload?.ownerAddress ?? payload?.owner_address ?? null,
    reservationExpiresAt: payload?.reservationExpiresAt ?? payload?.reservation_expires_at ?? payload?.expires_at ?? null,
    lastStatusReason: payload?.lastStatusReason ?? payload?.last_status_reason ?? null,
    lastCheckedAt: payload?.lastCheckedAt ?? payload?.last_checked_at ?? null,
    pass,
  };

  return {
    success: true,
    data,
  };
}

export function normalizePendingPurchase(raw: any): PendingPurchase {
  return {
    id: raw?.id ?? raw?.purchaseId ?? raw?.purchase_id ?? '',
    passId: raw?.passId ?? raw?.pass_id ?? raw?.pass?.id ?? '',
    status: raw?.status ?? 'pending',
    priceCents: Number(raw?.priceCents ?? raw?.price_cents ?? 0),
    currency: raw?.currency ?? 'EUR',
    createdAt: raw?.createdAt ?? raw?.created_at ?? new Date().toISOString(),
    reservationExpiresAt: raw?.reservationExpiresAt ?? raw?.reservation_expires_at ?? null,
    pass: {
      id: raw?.pass?.id ?? raw?.passId ?? raw?.pass_id ?? '',
      title: raw?.pass?.title ?? 'Untitled pass',
      description: raw?.pass?.description ?? null,
      tier: raw?.pass?.tier ?? 'bronze',
      slug: raw?.pass?.slug ?? '',
    },
  };
}

export function getExplorerTxUrl(hash?: string | null, chainId?: number | null): string | undefined {
  if (!hash) return undefined;
  if (chainId === 84532) return `https://sepolia.basescan.org/tx/${hash}`;
  return `https://basescan.org/tx/${hash}`;
}
