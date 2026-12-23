import type { ChannelAuditV2Experiment, ChannelPackagingAuditV2 } from '../../types/ctr';
import type { PublicDecision, PublicReview } from '../../types/publicChannelAudit';

export type EditorialTask = NonNullable<PublicReview['editorialTasks']>[number];

/** A published video whose thumbnail is worth making again. */
export interface Remake {
  key: string;
  title: string;
  /** What to change on the thumbnail. */
  change: string;
  videoIds: string[];
  experiment: ChannelAuditV2Experiment;
  decision?: PublicDecision;
}

/** Something to correct on YouTube itself: a title, a description, a label. No image to make. */
export interface Correction {
  key: string;
  title: string;
  change: string;
  why: string;
  videoIds: string[];
  decision?: PublicDecision;
  task?: EditorialTask;
}

export interface RemakesModel {
  remakes: Remake[];
  corrections: Correction[];
  /** The audit looked and found nothing wrong: that is an answer, not a missing section. */
  nothingWrong: boolean;
}

const videosOf = (evidence: { videoId: string }[] = []) => Array.from(new Set(evidence.map((item) => item.videoId)));

/** What to redo on the videos already online, most important first. */
export function readRemakes(audit: ChannelPackagingAuditV2): RemakesModel {
  const review = audit.publicReview;
  const experiments = [...(audit.experiments ?? [])].sort((a, b) => a.priority - b.priority);
  const decisions = review?.decisions ?? [];
  const known = new Set((audit.perVideo ?? []).map((video) => video.videoId));
  const testOf = (decision: PublicDecision) => experiments.find((experiment) => experiment.id === decision.experimentId);
  const decided = new Set(decisions.map((decision) => decision.experimentId));

  const remakes: Remake[] = [
    ...decisions.flatMap((decision) => {
      const experiment = testOf(decision);
      if (!experiment) return [];
      const tested = (experiment.videoIds ?? []).filter((id) => known.has(id));
      return [{ key: decision.id, title: decision.title, change: decision.change, videoIds: tested.length ? tested : videosOf(decision.evidence), experiment, decision }];
    }),
    ...experiments
      .filter((experiment) => !decided.has(experiment.id) && experiment.variantBrief?.thumbnail)
      .map((experiment) => ({ key: experiment.id, title: experiment.title, change: experiment.variantBrief.thumbnail, videoIds: experiment.videoIds ?? [], experiment })),
  ];

  const corrections: Correction[] = [
    ...(review?.editorialTasks ?? []).map((task) => ({ key: task.id, title: task.title, change: task.instruction, why: task.reason, videoIds: videosOf(task.evidence), task })),
    ...decisions.filter((decision) => !testOf(decision))
      .map((decision) => ({ key: decision.id, title: decision.title, change: decision.change, why: decision.possibleIssue, videoIds: videosOf(decision.evidence), decision })),
  ];

  return { remakes, corrections, nothingWrong: Boolean(review) && !remakes.length && !corrections.length };
}
