import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ThumbnailAudit } from '../../types/ctr';
import { audit as copy } from '../copy/audit';
import { Button, Checkbox, cn, InfoTip, Notice, Skeleton, Working } from '../ui';
import { type AuditSubject, DIRECTION_LIMIT, useFixInProject } from './useFixInProject';
import { categoryName, pairFixes, readScore, type ScoreTone } from './verdict';

export const SCORE_TONES: Record<ScoreTone, string> = { success: 'text-st-success-fg', warning: 'text-st-warning-fg', danger: 'text-st-danger-fg' };
/** The fixes read at a glance; the rest waits behind "Show more". */
const FIRST = 3;

export interface AuditVerdictProps {
  audit: ThumbnailAudit;
  subject: AuditSubject;
  /** The result just arrived where the form was: the score takes the focus the button had. */
  arriving?: boolean;
}

/** The score, what to fix first, and the way to fix it. */
export function AuditVerdict({ audit, subject, arriving = false }: AuditVerdictProps) {
  const score = readScore(audit.overallScore);
  const suggestions = useMemo(() => audit.suggestions ?? [], [audit.suggestions]);
  const { fixes } = useMemo(() => pairFixes(suggestions, audit.weaknesses ?? []), [suggestions, audit.weaknesses]);
  const [chosen, setChosen] = useState(() => suggestions.map(() => true));
  const [all, setAll] = useState(false);
  const project = useFixInProject({ ...subject, category: subject.category || audit.detectedNiche });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (arriving) heading.current?.focus({ preventScroll: true }); }, [arriving]);
  const direction = suggestions.filter((_, index) => chosen[index]).join('\n');
  const tooLong = direction.length > DIRECTION_LIMIT;
  const shown = all ? fixes : fixes.slice(0, FIRST);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-baseline gap-2">
        <h2 ref={heading} tabIndex={-1} className="flex items-baseline gap-2">
          <span className="sr-only">{copy.result.score}</span>
          <span className="text-hero font-semibold tabular-nums text-st-fg">{score.text}</span>
          <span aria-hidden="true" className="text-ui tabular-nums text-st-fg-3">{copy.result.outOf}</span>
          <span className="sr-only">{copy.result.outOfSpoken}</span>
          <span className={cn('ml-1 text-title font-semibold', SCORE_TONES[score.tone])}>{score.word}</span>
        </h2>
        <span className="translate-y-0.5"><InfoTip label={copy.result.score}>{copy.result.scoreInfo(categoryName(audit.detectedNiche))}</InfoTip></span>
      </div>
      {!fixes.length && <p className="text-ui text-st-fg-2">{copy.result.noFixes}</p>}
      {fixes.length > 0 && (
        <div>
          <h3 className="mb-3 text-ui-sm font-medium text-st-fg-2">{copy.result.fixes}</h3>
          <ol className="space-y-3">
            {shown.map((fix, index) => (
              <li key={index}>
                <Checkbox
                  label={fix.text}
                  checked={chosen[index]}
                  disabled={project.saving}
                  className="text-ui font-medium"
                  onChange={(checked) => setChosen((current) => current.map((was, position) => (position === index ? checked : was)))}
                />
                {fix.why && <p className="mt-0.5 pl-[1.625rem] text-ui-sm text-st-fg-2">{fix.why}</p>}
              </li>
            ))}
          </ol>
          {fixes.length > shown.length && (
            <Button variant="ghost" size="sm" className="-ml-2.5 mt-2" onClick={() => setAll(true)}>{copy.result.moreFixes(fixes.length - shown.length)}</Button>
          )}
        </div>
      )}
      <div className="mt-auto space-y-3">
        <Button variant="solid" size="lg" block loading={project.saving} disabled={tooLong} onClick={() => void project.open(direction)}>{fixes.length ? copy.result.fix : copy.result.another}</Button>
        {tooLong && <p role="alert" className="text-ui-xs text-st-danger-fg">{copy.result.tooMany}</p>}
        {project.failed && (
          <Notice
            tone="danger"
            action={subject.image && <Button size="sm" disabled={project.saving || tooLong} onClick={() => void project.open(direction, { withoutImage: true })}>{copy.result.withoutImage}</Button>}
          >
            {copy.result.notSaved}
          </Notice>
        )}
      </div>
    </div>
  );
}

/** The verdict while it is being written, line for line. */
export function VerdictSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex h-11 items-center"><Working className="text-ui">{label}</Working></div>
      <div className="space-y-5">
        <Skeleton className="h-3.5 w-20" />
        {[0, 1, 2].map((line) => (
          <div key={line} className="flex gap-2.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-4 w-11/12" /><Skeleton className="h-3.5 w-3/4" /></div>
          </div>
        ))}
      </div>
      <Skeleton className="mt-auto h-11 w-full rounded-xl" />
    </div>
  );
}
