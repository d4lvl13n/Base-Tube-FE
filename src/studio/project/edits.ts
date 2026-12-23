import type { ThumbnailEditTarget } from '../../components/common/PreciseThumbnailEditor';
import { readEditInstruction } from '../compose/editInstructions';
import { STUDIO_EDIT_PRESERVE, type StudioAudit, type StudioBrief, type StudioFinding, type StudioItemInput, type StudioOperation, type StudioVersion } from '../../types/thumbnailStudio';
import { brief as briefText } from '../copy/brief';
import { project as text } from '../copy/project';

export type EditKind = ThumbnailEditTarget | 'overlay' | 'correction';
export interface EditRequest {
  kind: EditKind;
  preserve?: StudioItemInput['preserve'];
  /** The creator's own words: the change, the exact text, or the fixes chosen in an audit. */
  text: string;
}
/** An edit and the version it changes, as the creator asked for it. */
export interface EditReview {
  versionId: string;
  request: EditRequest;
}

const KINDS: EditKind[] = ['custom', 'background', 'framing', 'expression', 'headline', 'overlay', 'correction'];
const storageKey = (account: string, projectId: string) => `thumbnail-studio:edit-reviews:v1:${account}:${projectId}`;

function isReview(value: unknown): value is EditReview {
  const review = value as EditReview;
  const preserve = review?.request?.preserve;
  return typeof review?.versionId === 'string'
    && KINDS.includes(review.request?.kind)
    && typeof review.request?.text === 'string'
    && (preserve === undefined || (Array.isArray(preserve) && preserve.every((item) => STUDIO_EDIT_PRESERVE.includes(item))));
}

/** What each started edit asked for survives a reload of this tab, by operation. */
export function loadEditReviews(account: string, projectId: string): Record<string, EditReview> {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey(account, projectId)) || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, review]) => isReview(review))) as Record<string, EditReview>;
  } catch {
    return {};
  }
}

export function saveEditReviews(account: string, projectId: string, reviews: Record<string, EditReview>) {
  try {
    if (Object.keys(reviews).length) sessionStorage.setItem(storageKey(account, projectId), JSON.stringify(reviews));
    else sessionStorage.removeItem(storageKey(account, projectId));
  } catch { /* Without storage the request is read from the operation itself. */ }
}

/** An edit started in another tab: its request, read from the work itself. */
export function editFromOperation(operation: StudioOperation): EditReview | null {
  const [item] = operation.items;
  if (operation.items.length !== 1 || !item || (item.action !== 'edit' && item.action !== 'overlay')) return null;
  const { input } = item;
  const asked = readEditInstruction(input.instruction || '');
  const request: EditRequest = item.action === 'overlay'
    ? { kind: 'overlay', text: input.text || '' }
    : asked
      ? { kind: asked.target, text: asked.words, preserve: input.preserve }
      // Not written by the editor: the fixes of an audit.
      : { kind: 'correction', text: input.instruction || '' };
  return { versionId: input.sourceVersionId || '', request };
}

/** The editor's button that asked for this. None for the fixes of an audit. */
export const editRole = ({ kind, text: words }: EditRequest) =>
  (kind === 'correction' ? null : kind !== 'headline' && kind !== 'overlay' ? 'change' : words.trim() ? 'write' : 'remove');

/** The change in one line, for the image being edited. */
export function editChange({ kind, text: words }: EditRequest): string {
  // What an audit protects is for the image service only.
  const wanted = (kind === 'correction' ? words.replace(/\s*Preserve:.*$/gm, '') : words).trim();
  if (kind !== 'headline' && kind !== 'overlay') return wanted;
  return wanted ? text.edit.replaceText(wanted) : text.edit.removeText;
}

/**
 * What an edit protects, beyond what the editor already shows. `headline`: the words on this very
 * image, never those of the details, which may be about newer thumbnails. Empty when nothing is.
 */
export function editLimits(brief: StudioBrief, headline: string | null, request: EditRequest): string {
  const changesText = request.kind === 'headline' || request.kind === 'overlay';
  const keeps = [
    !changesText && headline ? text.edit.keptText(headline) : '',
    brief.logoAssetId && brief.rules.logos === 'allow' ? text.edit.keptLogo : '',
  ].filter(Boolean);
  const avoids = (['faces', 'logos', 'prices'] as const).filter((rule) => brief.rules[rule] === 'forbid').map((rule) => briefText.rules[rule].toLowerCase());
  return [
    keeps.length ? text.edit.keeps(keeps) : '',
    avoids.length ? text.edit.avoids(avoids) : '',
    ...brief.rules.additional.map((rule) => (/[.!?]$/.test(rule) ? rule : `${rule}.`)),
  ].filter(Boolean).join(' ');
}

/**
 * The advice still open on a version without an audit of its own: from the nearest version it
 * came from, less the fixes made since. Null when there is none.
 */
export function openAdvice(version: StudioVersion, versions: StudioVersion[], audits: StudioAudit[]): { audit: StudioAudit; findings: StudioFinding[] } | null {
  const made: string[] = [];
  const seen = new Set<string>();
  let at: StudioVersion | undefined = version;
  while (at && at.parentVersionId && !seen.has(at.id)) {
    seen.add(at.id);
    made.push(at.instruction || '');
    const parentVersionId: string = at.parentVersionId;
    const audit = audits.find((item) => item.versionId === parentVersionId);
    if (audit) {
      const findings = audit.result.findings.filter((finding) => !made.some((instruction) => instruction.includes(finding.proposedChange)));
      return findings.length ? { audit, findings } : null;
    }
    at = versions.find((item) => item.id === parentVersionId);
  }
  return null;
}

/** The chosen fixes of an audit as one instruction for the image service. */
export const correctionFor = (findings: StudioFinding[]) =>
  findings.map((finding) => `${finding.proposedChange}${finding.preserve.length ? ` Preserve: ${finding.preserve.join('; ')}.` : ''}`).join('\n');
