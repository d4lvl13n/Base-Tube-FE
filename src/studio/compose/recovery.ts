import { counts, emptyDesign, slots, type Design } from '../../types/studioComposition';

/** The work in progress of one account, kept in this browser for a day. Image ids only, never the images. */
const PREFIX = 'thumbnail-studio:compose:v1:';
const TTL = 24 * 60 * 60 * 1000;
/** A new composition and each saved one opened again have their own work: one never erases another. */
const place = (account: string, opened?: string) => `${PREFIX}${account}:${opened ?? 'new'}`;

/** `version` is the saved version the design continues, if it was saved once. */
export interface Recovered { design: Design; version?: string; name: string; template: string }
interface Stored extends Recovered { expiresAt: number }

const isPhoto = (value: unknown) => {
  const photo = value as Record<string, unknown> | null | undefined;
  return Boolean(photo) && typeof photo!.assetId === 'string' && ['x', 'y', 'zoom', 'saturation', 'brightness'].every((key) => typeof photo![key] === 'number');
};
const isSpot = (value: any) => value === undefined || (typeof value?.x === 'number' && typeof value.y === 'number');
/** Anything that is not a whole design is ignored: a half-read one would break the canvas. */
export function isDesign(value: unknown): value is Design {
  const design = value as Record<string, any> | null;
  if (!design || typeof design !== 'object' || !(design.layout in counts) || !isPhoto(design.a)) return false;
  if (slots.slice(1).some((slot) => design[slot] !== undefined && !isPhoto(design[slot]))) return false;
  if (design.logo !== null && !(typeof design.logo?.assetId === 'string' && typeof design.logo.width === 'number' && typeof design.logo.position === 'string')) return false;
  const blank = emptyDesign() as Record<string, any>;
  return ['divider', 'division', 'accent'].every((key) => typeof design[key] === typeof blank[key])
    && Boolean(design.title) && isSpot(design.title.place) && isSpot(design.title.badgePlace) && Object.keys(blank.title).every((key) => typeof design.title[key] === typeof blank.title[key]);
}

/** Work older than a day goes away, whichever page it was on. */
function dropExpired(now: number) {
  Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? '').filter((key) => key.startsWith(PREFIX)).forEach((key) => {
    let expiresAt = 0;
    try { expiresAt = JSON.parse(localStorage.getItem(key) ?? '').expiresAt; } catch { /* Unreadable: it goes too. */ }
    if (!(expiresAt > now)) localStorage.removeItem(key);
  });
}

/** `opened` is the saved version in the page's address, if any. */
export function loadRecovery(account: string, opened: string | undefined, now = Date.now()): Recovered | null {
  try {
    dropExpired(now);
    const raw = localStorage.getItem(place(account, opened));
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (!isDesign(stored.design)) return null;
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    return { design: stored.design, version: text(stored.version) || undefined, name: text(stored.name), template: text(stored.template) };
  } catch { return null; }
}
export function saveRecovery(account: string, opened: string | undefined, work: Recovered, now = Date.now()) {
  const stored: Stored = { ...work, expiresAt: now + TTL };
  try { localStorage.setItem(place(account, opened), JSON.stringify(stored)); } catch { /* Storage is full or off: the design lasts until the page closes. */ }
}
export function clearRecovery(account: string, opened: string | undefined) {
  try { localStorage.removeItem(place(account, opened)); } catch { /* Nothing was kept. */ }
}
