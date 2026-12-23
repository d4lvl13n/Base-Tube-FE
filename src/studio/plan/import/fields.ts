import type {
  AnalyticsImportAnalysis,
  AnalyticsImportCoverage,
  AnalyticsImportField,
  AnalyticsImportLocale,
  AnalyticsImportMapping,
} from '../../../types/ctr';
import { plan as copy } from '../../copy/plan';
import { formatDay } from '../format';

const words = copy.import;

/** What a column can be, in the order a creator thinks about them. */
export const IMPORT_FIELDS = Object.keys(words.fields) as AnalyticsImportField[];
const NUMBERS = IMPORT_FIELDS.filter((field) => field !== 'videoId');

/**
 * Column position → what it is; `undefined` is not imported. The position is the identity,
 * never the header: two columns called "Views" are legal in a YouTube Studio export.
 */
export type ColumnAssignments = Record<number, AnalyticsImportField | undefined>;

/** The video IDs and at least one number: anything less imports nothing. */
export const mappingIsUsable = (assignments: ColumnAssignments): boolean => {
  const chosen = Object.values(assignments);
  return chosen.includes('videoId') && NUMBERS.some((field) => chosen.includes(field));
};

/**
 * Every field is sent, with its column or an explicit `null`: a suggestion the creator
 * removed must not survive on the server.
 */
export const toImportMapping = (assignments: ColumnAssignments): AnalyticsImportMapping => {
  const mapping = Object.fromEntries(IMPORT_FIELDS.map((field) => [field, null])) as AnalyticsImportMapping;
  Object.entries(assignments).forEach(([index, field]) => { if (field) mapping[field] = Number(index); });
  return mapping;
};

/** One field, one column: giving it to a column takes it from the other. */
export const assignColumn = (assignments: ColumnAssignments, index: number, field?: AnalyticsImportField): ColumnAssignments => {
  const next = Object.fromEntries(Object.entries(assignments).map(([key, value]) => [key, field && value === field ? undefined : value])) as ColumnAssignments;
  next[index] = field;
  return next;
};

/** What the server recognized in the file. */
export function recognizedColumns({ suggestedMapping, detectedColumns }: AnalyticsImportAnalysis): ColumnAssignments {
  const found: ColumnAssignments = {};
  const taken = new Set<AnalyticsImportField>();
  const take = (index: number, field: AnalyticsImportField) => { found[index] = field; taken.add(field); };
  Object.entries(suggestedMapping ?? {}).forEach(([field, index]) => {
    if (typeof index === 'number') take(index, field as AnalyticsImportField);
  });
  detectedColumns?.forEach(({ index, suggestedField }) => {
    if (!found[index] && suggestedField && !taken.has(suggestedField)) take(index, suggestedField);
  });
  return found;
}

export type CoverageKind = AnalyticsImportCoverage['kind'];

export const coverageFromForm = (kind: CoverageKind | null, startDate: string, endDate: string): AnalyticsImportCoverage | null => {
  if (kind === 'lifetime') return { kind };
  return kind === 'date_range' && startDate && endDate && startDate <= endDate ? { kind, startDate, endDate } : null;
};

export const describeCoverage = (coverage: AnalyticsImportCoverage): string =>
  coverage.kind === 'lifetime' ? copy.metrics.lifetime : copy.metrics.range(formatDay(coverage.startDate), formatDay(coverage.endDate));

export const LOCALES = Object.keys(words.locales) as AnalyticsImportLocale[];

const MEGABYTE = 1024 * 1024;

/** The limits of the server, checked before sending. Returns what is wrong, or null. */
export function fileProblem(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  if (!file.name.toLowerCase().endsWith('.csv') && !['text/csv', 'application/csv'].includes(file.type)) return words.notCsv;
  return file.size > 5 * MEGABYTE ? words.tooLarge((file.size / MEGABYTE).toFixed(1)) : null;
}
