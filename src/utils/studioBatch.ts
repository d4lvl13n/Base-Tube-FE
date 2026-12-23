import { errors } from "../studio/copy/errors";
import type { StudioProject, StudioQuoteInput } from "../types/thumbnailStudio";
export function buildStudioBatchQuote(
  projects: StudioProject[],
  counts: Record<string, number>,
  quality: "standard" | "high",
): StudioQuoteInput {
  if (!projects.length || projects.length > 3)
    throw new Error(errors.batch.howMany);
  if (
    projects.length > 1 &&
    (!projects[0].youtubeChannelId ||
      projects.some(
        (project) => project.youtubeChannelId !== projects[0].youtubeChannelId,
      ))
  )
    throw new Error(errors.batch.oneChannel);
  // A hidden (archived) project is included: starting its work restores it.
  if (projects.some((project) => !project.currentRevision.brief.videoTitle.trim()))
    throw new Error(errors.batch.needsTitle);
  const items = projects.flatMap((project) => {
    const count = counts[project.id] || 2;
    if (![1, 2].includes(count))
      throw new Error(errors.batch.perVideo);
    return Array.from({ length: count }, (_, index) => ({
      projectId: project.id,
      revisionId: project.currentRevisionId,
      action: "generate" as const,
      input: { conceptIndex: index, conceptCount: count, quality },
    }));
  });
  if (items.length > 6) throw new Error(errors.batch.limit);
  return { items };
}
