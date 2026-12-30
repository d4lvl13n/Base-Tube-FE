import { SPACE_LIMITS, type CreatorFile, type CreatorFiles } from '../../../../types/passSpace';
import { hubPassSpace } from '../../../copy/hubPassSpace';

const words = hubPassSpace.files.refused;
const VIDEOS = new Set(['mp4', 'mov', 'm4v', 'avi', 'mkv', 'webm', 'wmv', 'mpg', 'mpeg']);

/** "pdf" for "Workbook.PDF". Null when the name has none. */
const extensionOf = (name: string): string | null => /[^.\s].*\.([^.\s]+)$/.exec(name)?.[1].toLowerCase() ?? null;

/** The longest name the server keeps, with its extension. */
export function fittingName(name: string): string {
  if (name.length <= SPACE_LIMITS.fileNameLength) return name;
  const end = `.${extensionOf(name) ?? ''}`;
  return name.slice(0, SPACE_LIMITS.fileNameLength - end.length).trimEnd() + name.slice(-end.length);
}

type State = Pick<CreatorFiles, 'usage' | 'limits'>;
export interface NewFiles {
  accepted: { file: File; fileName: string }[];
  /** One sentence per file that is not sent. */
  refused: string[];
}

/**
 * What the server would refuse is refused here, before anything is sent. `waiting`: chosen files the
 * server does not know yet. `replacing`: the file whose place the new one takes.
 */
export function checkFiles(files: readonly File[], { usage, limits }: State, waiting: readonly File[] = [], replacing?: CreatorFile): NewFiles {
  let items = usage.items + waiting.length - (replacing ? 1 : 0);
  let bytes = usage.bytes + waiting.reduce((sum, { size }) => sum + size, 0) - (replacing?.sizeBytes ?? 0);
  const accepted: NewFiles['accepted'] = [];
  const refused: string[] = [];
  for (const file of files) {
    const extension = extensionOf(file.name);
    const problem = extension && VIDEOS.has(extension) ? words.video(file.name)
      : !extension || !limits.extensions.includes(extension) ? words.kind(file.name)
      : !file.size ? words.empty(file.name)
      : file.size > limits.bytesPerFile ? words.size(file.name, limits.bytesPerFile)
      : items >= limits.items ? words.items(file.name, limits.items)
      : bytes + file.size > limits.bytesPerPass ? words.room(file.name, limits.bytesPerPass)
      : null;
    if (problem) { refused.push(problem); continue; }
    items += 1;
    bytes += file.size;
    accepted.push({ file, fileName: fittingName(file.name) });
  }
  return { accepted, refused };
}

/** The space is said once it runs short. */
export const nearlyFull = ({ usage, limits }: State): string | null =>
  usage.bytes >= limits.bytesPerPass * 0.8 ? hubPassSpace.files.space(usage.bytes, limits.bytesPerPass)
    : usage.items >= limits.items * 0.8 ? hubPassSpace.files.items(usage.items, limits.items)
      : null;
