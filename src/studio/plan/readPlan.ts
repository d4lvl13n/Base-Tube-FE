import type { ChannelPackagingAuditV2, PeerComparison, Recommendation, UnderstandingFinding, WatchedVideo } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { cleanFact, sentences, upperFirst } from './format';
import { readNumbers, videoFinder, type FindVideo, type PlanNumbersModel, type PlanVideo } from './readNumbers';

export type CreatorPlan = NonNullable<NonNullable<ChannelPackagingAuditV2['publicReview']>['creatorPlan']>;

export interface PlanIdea { title: string; brief: string; why: string; basedOn?: PlanVideo }
export interface PlanMove extends Recommendation { video?: PlanVideo; peer?: PeerComparison }
export interface PlanTest { text: string; current?: string; next?: string }
export interface Contrast { key: string; dimension: string; usual: string; best: string; why?: string }
export interface NumberFinding { headline: string; lines: string[]; videos: PlanVideo[]; action: string }
export interface ThumbnailStyle { name: string; description: string; videos: PlanVideo[] }
export type OtherVideo = NonNullable<ChannelPackagingAuditV2['swipeFile']>['examples'][number];

export interface PlanModel {
  find: FindVideo;
  titleOf: (id: string) => string;
  numbers: PlanNumbersModel;
  ideas: PlanIdea[];
  moves: PlanMove[];
  test: PlanTest | null;
  findings: UnderstandingFinding[];
  watched: WatchedVideo[];
  limitations: string[];
  contrasts: Contrast[];
  styles: ThumbnailStyle[];
  numberFindings: NumberFinding[];
  others: OtherVideo[];
}

const present = <T,>(value: T | undefined): value is T => value !== undefined;

/** Everything the four parts of the plan show, read once from an audit. */
export function readPlan(audit: ChannelPackagingAuditV2): PlanModel {
  const find = videoFinder(audit);
  const numbers = readNumbers(audit, find);
  const plan = audit.publicReview?.creatorPlan;
  const seen = audit.channelUnderstanding;
  const moves = (seen?.recommendations ?? []).map((move) => {
    const peer = move.peerVideoId ? seen?.peers?.find((row) => row.videoId === move.peerVideoId) : undefined;
    return { ...move, peer, video: move.videoIds.map(find).find(present) };
  });
  // Once the videos were watched, what they show leads: the readings made from public numbers
  // and thumbnails alone say the same thing less precisely.
  const watchedFirst = moves.length > 0 || (seen?.findings.length ?? 0) > 0;
  const titles = new Map([...(seen?.videos ?? []), ...(seen?.peerVideos ?? [])].map((video) => [video.videoId, video.title]));

  return {
    find, numbers, moves,
    titleOf: (id) => titles.get(id) || find(id)?.title || '',
    ideas: (plan?.ideas ?? []).map((idea) => ({ title: idea.title, brief: idea.thumbnailBrief, why: idea.rationale, basedOn: (idea.evidenceVideoIds ?? []).map(find).find(present) })),
    test: plan && (plan.testCurrent || plan.testNew) ? { text: testText(plan.test), current: plan.testCurrent, next: plan.testNew } : null,
    findings: seen?.findings ?? [],
    watched: seen?.videos ?? [],
    limitations: seen?.limitations ?? [],
    contrasts: watchedFirst || !numbers.usual || !numbers.best ? [] : readContrasts(audit, numbers.usualExampleId),
    styles: (plan?.families ?? []).map((family) => ({
      name: family.name, description: family.description,
      videos: Array.from(new Set(family.evidence.map((item) => item.videoId))).map(find).filter(present).slice(0, 3),
    })),
    numberFindings: watchedFirst ? [] : readFindings(audit, numbers, find),
    others: [...(audit.swipeFile?.examples ?? [])].sort((a, b) => b.views - a.views).slice(0, 6),
  };
}

/** The plan names its two versions by field name; a creator reads A and B. */
const testText = (value = '') => value.replace(/\btestCurrent\b/g, copy.test.versionA).replace(/\btestNew\b/g, copy.test.versionB);

/** One row per dimension, against the usual video shown above when it was compared. */
function readContrasts(audit: ChannelPackagingAuditV2, usualExampleId?: string): Contrast[] {
  const all = audit.comparativeSummary?.contrasts ?? [];
  return Array.from(new Set(all.map((contrast) => contrast.dimension))).map((dimension) => {
    const same = all.filter((contrast) => contrast.dimension === dimension);
    const shown = same.find((contrast) => contrast.exampleVideoId === usualExampleId) ?? same[0];
    return {
      key: dimension, dimension: dimension.replace(/\s*\/\s*/g, ' & '), usual: cleanFact(shown.exampleFact), best: cleanFact(shown.standoutFact),
      why: shown.whyItMatters || same.find((contrast) => contrast.whyItMatters)?.whyItMatters,
    };
  });
}

/** What was computed from the public numbers, without the sentences the format table already says. */
function readFindings(audit: ChannelPackagingAuditV2, numbers: PlanNumbersModel, find: FindVideo): NumberFinding[] {
  return (audit.publicReview?.findings ?? []).map((finding) => ({
    headline: finding.headline,
    lines: sentences(finding.detail).filter((line) => !numbers.formats.some((format) => line.startsWith(`${format.label}:`))),
    videos: finding.videoIds.length <= 4 ? finding.videoIds.map(find).filter(present) : [],
    action: upperFirst(finding.action.replace(/^For the next video,?\s*/i, '')),
  }));
}

export interface PlanParts { next: boolean; videos: boolean; numbers: boolean; peers: boolean }

/** Which parts have something to show: an empty tab is not drawn. */
export function planParts(audit: ChannelPackagingAuditV2): PlanParts {
  const model = readPlan(audit);
  return {
    next: model.numbers.statement.length > 0 || Boolean(model.numbers.breakout) || model.ideas.length > 0 || model.moves.length > 0 || Boolean(model.test),
    videos: model.findings.length > 0 || model.watched.length > 0 || model.contrasts.length > 0 || model.styles.length > 0,
    numbers: hasFormats(model.numbers) || model.numberFindings.length > 0,
    peers: model.others.length > 0,
  };
}

/** Shorts are only compared with long videos when both were counted. */
export const hasFormats = ({ formats, shorts, long }: PlanNumbersModel) => formats.length > 0 || Boolean(shorts && long);
