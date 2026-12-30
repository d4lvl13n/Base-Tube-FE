import type { CreatePassRequest } from '../../../../types/pass';
import type { PriceTierDto } from '../../../../utils/passPricing';

/** One price (the default) or a price that rises by tiers. */
export type PricingMode = 'single' | 'tiered';

export interface VideoRow {
  /** The video's address on YouTube. */
  value: string;
  title?: string;
  /** What it is about, in the creator's words. */
  description?: string;
  /** Seconds. */
  duration?: number;
  thumbnail_url?: string;
}

/** A pass as it is typed. A number left empty is `undefined`, never 0. */
export interface PassForm {
  title: string;
  /** HTML. */
  description?: string;
  /** One price; with tiers, the start price (the first tier's). Minor units. */
  price_cents?: number;
  currency?: string;
  pricing_mode?: PricingMode;
  /** Tiers only: what the last passes cost. */
  final_price_cents?: number;
  /** Tiers only: how many tiers are built (2 to 10). */
  tier_count?: number;
  /** Tiers only: the grid, built from the three entries above and then editable. */
  price_tiers?: PriceTierDto[];
  /** How many passes exist. Every pass has a number. */
  supply_cap?: number;
  /** The most passes one person may buy (1 to supply_cap). */
  max_per_buyer?: number;
  /** In the order customers get them. */
  src_urls: VideoRow[];
}

const YOUTUBE_URL = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;

/** Every shape a video's link is copied in: watch, short, live, embed, from a phone. */
const VIDEO_LINK = /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|(?:shorts|live|embed|v)\/)|youtu\.be\/)([\w-]{11})(?![\w-])/;

/** The id of the video a link opens, or `null` when it opens none. */
export const videoIdOf = (link: string): string | null => link.trim().match(VIDEO_LINK)?.[1] ?? null;

/** One address per video: the server reads the id from this shape only. */
export const watchAddress = (id: string): string => `https://www.youtube.com/watch?v=${id}`;

/** The rows that hold a usable YouTube link. */
export const validVideoRows = (rows: VideoRow[] | undefined): VideoRow[] =>
  (rows ?? []).filter((row) => YOUTUBE_URL.test(row?.value?.trim() ?? ''));

/** The pass sells by a grid of two tiers or more. */
export const isTieredForm = (form: Pick<PassForm, 'pricing_mode' | 'price_tiers'>): boolean =>
  form.pricing_mode === 'tiered' && Array.isArray(form.price_tiers) && form.price_tiers.length >= 2;

/** The request that creates the pass. The form has been checked: its price is there. */
export function transformFormToApiFormat(form: PassForm): CreatePassRequest {
  const videos = validVideoRows(form.src_urls).map((row) => ({
    src_url: row.value,
    title: row.title,
    duration: row.duration,
    ...(row.description?.trim() && { description: row.description.trim() }),
  }));
  // With tiers the grid is the price: the pass's own price is its first tier's.
  const grid = isTieredForm(form) ? form.price_tiers! : null;
  return {
    title: form.title,
    description: form.description,
    price_cents: grid ? grid[0].priceCents : (form.price_cents as number),
    currency: form.currency,
    supply_cap: form.supply_cap,
    max_per_buyer: form.max_per_buyer,
    ...(grid && { price_tiers: grid }),
    ...(videos.length === 1 && { src_url: videos[0].src_url }),
    videos,
  };
}
