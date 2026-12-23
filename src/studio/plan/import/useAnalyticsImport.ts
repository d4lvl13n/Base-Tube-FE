import { useState } from 'react';
import ctrApi, { ANALYTICS_IMPORT_UNAVAILABLE } from '../../../api/ctr';
import type { AnalyticsImportAnalysis, AnalyticsImportField, AnalyticsImportLocale, AnalyticsImportResult } from '../../../types/ctr';
import { plan as copy } from '../../copy/plan';
import { assignColumn, coverageFromForm, fileProblem, LOCALES, mappingIsUsable, recognizedColumns, toImportMapping, type ColumnAssignments, type CoverageKind } from './fields';

export type ImportStep = 'file' | 'mapping' | 'coverage' | 'review' | 'done';

const words = copy.import;

/**
 * One import, from the file to the saved numbers:
 *   file      → analyze: reads the file, saves nothing
 *   mapping   → only when a column was not recognized, or to correct one
 *   coverage  → confirm: checks everything, still saves nothing, gives a single-use token
 *   review    → commit: the only call that saves
 * The dates and the number format are never chosen for the creator: a wrong format multiplies
 * every value by 1,000. What the file looks like is said next to the choice, not chosen.
 */
export function useAnalyticsImport() {
  const [step, setStep] = useState<ImportStep>('file');
  const [analysis, setAnalysis] = useState<AnalyticsImportAnalysis | null>(null);
  const [assignments, setAssignments] = useState<ColumnAssignments>({});
  const [kind, setKind] = useState<CoverageKind | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [locale, setLocale] = useState<AnalyticsImportLocale | null>(null);
  const [result, setResult] = useState<AnalyticsImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const coverage = coverageFromForm(kind, startDate, endDate);
  const go = (next: ImportStep) => { setError(null); setStep(next); };

  /** Runs one call; `work` returns what went wrong, or nothing. */
  const attempt = async (failed: string, work: () => Promise<string | void>) => {
    setError(null);
    setBusy(true);
    try {
      setError((await work()) || null);
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : '';
      if (message === ANALYTICS_IMPORT_UNAVAILABLE) setUnavailable(true);
      else setError(message || failed);
    } finally {
      setBusy(false);
    }
  };

  const chooseFile = (file: File) => {
    const problem = fileProblem(file);
    if (problem) { setError(problem); return undefined; }
    return attempt(words.analyzeFailed, async () => {
      const read = await ctrApi.analyzeAnalyticsImport(file);
      if (read.status === 'rejected') return read.rejectionReason || words.unreadable;
      setAnalysis(read);
      setAssignments(recognizedColumns(read));
      setStartDate(read.detectedCoverage?.startDate?.slice(0, 10) ?? '');
      setEndDate(read.detectedCoverage?.endDate?.slice(0, 10) ?? '');
      setKind(null);
      setLocale(null);
      setResult(null);
      setStep(read.needsMapping ? 'mapping' : 'coverage');
      return undefined;
    });
  };

  const check = () => attempt(words.coverage.failed, async () => {
    if (!analysis || !coverage || !locale) return undefined;
    const checked = await ctrApi.confirmAnalyticsImport(analysis.importId, { mapping: toImportMapping(assignments), coverage, locale });
    if (checked.status === 'rejected') return checked.rejectionReason || words.coverage.rejected;
    setResult(checked);
    setStep('review');
    return undefined;
  });

  const save = () => attempt(words.review.failed, async () => {
    if (!analysis || !result?.validationToken) return words.review.expired;
    setResult(await ctrApi.commitAnalyticsImport(analysis.importId, result.validationToken));
    setStep('done');
    return undefined;
  });

  return {
    step, go, analysis, busy, error, unavailable,
    chooseFile, check, save, result,
    columns: { assignments, usable: mappingIsUsable(assignments), assign: (index: number, field?: AnalyticsImportField) => setAssignments((was) => assignColumn(was, index, field)) },
    dates: {
      kind, setKind, startDate, setStartDate, endDate, setEndDate, locale, setLocale,
      detected: analysis?.detectedCoverage,
      detectedLocale: LOCALES.find((code) => code === analysis?.detectedLocale) ?? null,
      wrongOrder: kind === 'date_range' && Boolean(startDate && endDate) && startDate > endDate,
      ready: Boolean(coverage && locale),
    },
  };
}

export type AnalyticsImport = ReturnType<typeof useAnalyticsImport>;
