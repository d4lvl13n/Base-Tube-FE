import type { CreditPack } from '../../types/ctr';

/** Best value = most credits per unit of currency. */
export function bestValuePackId(packs: CreditPack[]): string | null {
  let best: { id: string; ratio: number } | null = null;
  for (const pack of packs) {
    const ratio = pack.priceCents > 0 ? pack.credits / pack.priceCents : Infinity;
    if (!best || ratio > best.ratio) best = { id: pack.id, ratio };
  }
  return best?.id ?? null;
}

/** Whether the action is still out of reach once the pack is bought. */
export const packTooSmall = (pack: CreditPack, available: number | null, needed: number | null | undefined): boolean =>
  available !== null && Boolean(needed) && available + pack.credits < needed!;
