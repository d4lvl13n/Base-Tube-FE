import React, { useEffect, useState } from 'react';
import type { StudioAudit, StudioFinding, StudioVersion } from '../../types/thumbnailStudio';
import { AudienceOpinions } from '../audit/AuditDetails';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { Button, Checkbox, Disclosure, Notice } from '../ui';
import { correctionFor } from './edits';
import { PanelBody, PanelFooter } from './panel';
import { Paid } from './parts';
import { useWorkspace } from './useWorkspace';

const SHOWN = 5;

export interface AuditReportProps {
  audit: StudioAudit;
  /** The version the fixes are for. */
  version: StudioVersion;
  /** The audit was of an earlier version: what it advised and is still to do. */
  left?: StudioFinding[];
  before: React.ReactNode;
  after: React.ReactNode;
}

/** One audit: the fixes to tick, then what works. Pointing at a fix shows its place on the image. */
export function AuditReport({ audit, version, left, before, after }: AuditReportProps) {
  const { data, versions, work, setFocusBox } = useWorkspace();
  const versionId = version.id;
  const findings = left ?? audit.result.findings;
  // What it said of the whole image is about the earlier one.
  const { strengths, limitations, personaOpinion } = left ? { strengths: [], limitations: [], personaOpinion: undefined } : audit.result;
  const stale = audit.revisionId !== data.currentRevisionId;
  const ordered = [...findings.filter((finding) => finding.severity === 'must_fix'), ...findings.filter((finding) => finding.severity !== 'must_fix')];
  // What must be fixed is ticked, until an edit of this version was started since the audit: it may hold these fixes.
  const editing = work.editing(versionId);
  const edited = Boolean(left || editing) || versions.some((other) => other.parentVersionId === versionId && other.createdAt > audit.createdAt);
  const [picked, setPicked] = useState<string[] | null>(null);
  const chosen = picked ?? (edited ? [] : ordered.filter((finding) => finding.severity === 'must_fix' && finding.editable).map((finding) => finding.id));
  const [all, setAll] = useState(false);
  useEffect(() => () => setFocusBox(null), [setFocusBox]);

  const shown = all ? ordered : ordered.slice(0, SHOWN);
  const fixes = findings.filter((finding) => chosen.includes(finding.id));
  const ids = fixes.map((finding) => finding.id);
  const instruction = correctionFor(fixes);
  const apply = async () => { if (await work.correct(version, instruction, ids, Boolean(left))) setPicked([]); };
  const group = (title: string, items: StudioFinding[]) => items.length > 0 && (
    <section>
      <h2 className="mb-1.5 text-ui-sm font-medium text-st-fg-2">{title}</h2>
      <ul className="-mx-2">
        {items.map((finding) => (
          <Fix
            key={finding.id}
            finding={finding}
            checked={chosen.includes(finding.id)}
            disabled={stale || Boolean(editing) || work.operation.busy}
            onChange={(checked) => setPicked(checked ? [...chosen, finding.id] : chosen.filter((id) => id !== finding.id))}
            onPoint={setFocusBox}
          />
        ))}
      </ul>
    </section>
  );
  return (
    <>
      <PanelBody>
        {before}
        {left && <p className="text-ui-sm text-st-fg-2">{text.audit.carried}</p>}
        {stale && findings.length > 0 && <Notice tone="warning">{text.audit.stale}</Notice>}
        {!findings.length && <p className="text-ui text-st-fg">{text.audit.clean}</p>}
        {group(text.audit.first, shown.filter((finding) => finding.severity === 'must_fix'))}
        {group(text.audit.then, shown.filter((finding) => finding.severity !== 'must_fix'))}
        {ordered.length > SHOWN && <Button size="sm" variant="ghost" className="-ml-2.5 !mt-1" onClick={() => setAll(!all)}>{all ? common.showLess : common.showMore}</Button>}
        {(strengths.length > 0 || limitations.length > 0) && (
          <div className="border-t border-st-line">
            {strengths.length > 0 && <Disclosure summary={text.audit.works}><Lines items={strengths} /></Disclosure>}
            {limitations.length > 0 && <Disclosure summary={text.audit.limits}><Lines items={limitations} /></Disclosure>}
          </div>
        )}
        {personaOpinion && <AudienceOpinions opinions={personaOpinion} />}
        {after}
      </PanelBody>
      {findings.some((finding) => finding.editable) && (
        <PanelFooter>
          <Paid
            action={work.keys.correction(versionId, ids)}
            label={text.audit.apply(fixes.length)}
            credits={work.editCredits}
            disabled={stale || !fixes.length || Boolean(editing)}
            running={editing?.kind === 'correction' ? text.running.edit : null}
            buttonClassName="w-full"
            onRun={() => void apply()}
          />
        </PanelFooter>
      )}
    </>
  );
}

const Lines = ({ items }: { items: string[] }) => <ul className="space-y-2 text-ui-sm text-st-fg-2">{items.map((item) => <li key={item}>{item}</li>)}</ul>;

/** The words of the video, not the image: changed in Video. */
const isTitle = (finding: StudioFinding) => finding.category === 'title_fit' && !finding.editable;

function Fix({ finding, checked, disabled, onChange, onPoint }: { finding: StudioFinding; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void; onPoint: (box: StudioFinding['box'] | null) => void }) {
  const { editTitle } = useWorkspace();
  const point = () => onPoint(finding.box ?? null);
  const away = () => onPoint(null);
  const notes = [finding.evidence === 'hypothesis' && text.audit.guess, !finding.editable && !isTitle(finding) && text.audit.byHand].filter(Boolean);
  return (
    <li onPointerEnter={point} onPointerLeave={away} onFocus={point} onBlur={away} className="rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-st-fill">
      {finding.editable
        ? <Checkbox label={finding.proposedChange} checked={checked} disabled={disabled} onChange={onChange} className="text-ui-sm font-medium" />
        : <p className="text-ui-sm font-medium text-st-fg">{finding.proposedChange}</p>}
      <p className={finding.editable ? 'mt-0.5 pl-[1.625rem] text-ui-sm text-st-fg-2' : 'mt-0.5 text-ui-sm text-st-fg-2'}>
        {finding.observation}
      </p>
      {/* The audit speaks the video's language, this line the app's: apart, so they never make one sentence. */}
      {notes.length > 0 && <p className={finding.editable ? 'mt-1 pl-[1.625rem] text-ui-xs text-st-fg-3' : 'mt-1 text-ui-xs text-st-fg-3'}>{notes.join(' ')}</p>}
      {isTitle(finding) && <Button size="sm" className="mt-2" onClick={editTitle}>{text.audit.changeTitle}</Button>}
    </li>
  );
}
