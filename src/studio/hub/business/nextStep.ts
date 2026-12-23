/** What a creator without sales does next, and the links they share. */
import type { PassRow } from '../../../types/creatorBusiness';

export type NextStep =
  | { kind: 'no_pass' }
  | { kind: 'draft'; passId: string; title: string; status: PassRow['status'] }
  | { kind: 'share'; passId: string; title: string; publicUrl: string }
  /** A pass was published and none can be bought (paused, sold out, sales switched off, or blocked). */
  | { kind: 'not_selling' };

const UNPUBLISHED: ReadonlyArray<PassRow['status']> = ['draft', 'publishing', 'publish_failed'];

/** Create a pass, share the one on sale, or finish the first one (rows are newest first). */
export function nextStep(passes: readonly PassRow[]): NextStep {
  if (!passes.length) return { kind: 'no_pass' };
  const onSale = passes.find((pass) => pass.status === 'on_sale');
  if (onSale) return { kind: 'share', passId: onSale.passId, title: onSale.title, publicUrl: onSale.publicUrl };
  const draft = passes.find((pass) => UNPUBLISHED.includes(pass.status));
  if (draft && passes.every((pass) => UNPUBLISHED.includes(pass.status))) return { kind: 'draft', passId: draft.passId, title: draft.title, status: draft.status };
  return { kind: 'not_selling' };
}

/** A campaign name as a tag: "Spring launch!" → "spring-launch". */
export const campaignSlug = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/** The pass link with UTM tags added (existing query kept, utm_* replaced). */
export function taggedLink(url: string, tags: { source: string; medium: string; campaign?: string }): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  parsed.searchParams.set('utm_source', tags.source);
  parsed.searchParams.set('utm_medium', tags.medium);
  const campaign = tags.campaign ? campaignSlug(tags.campaign) : '';
  if (campaign) parsed.searchParams.set('utm_campaign', campaign);
  else parsed.searchParams.delete('utm_campaign');
  return parsed.toString();
}
