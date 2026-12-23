import React, { useEffect, useMemo, useState } from 'react';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import type { StudioAudit, StudioVersion } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { timeAgo } from '../time';
import { Button, Checkbox, InfoTip, Select } from '../ui';
import { AuditReport } from './AuditReport';
import { openAdvice } from './edits';
import { PanelBody } from './panel';
import { FailedWork, MakingStatus, Paid } from './parts';
import { useWorkspace } from './useWorkspace';

/** The audits of a version, newest first, with the older pages, or the advice left from an earlier version. */
function useAudits(version?: StudioVersion) {
  const { data, versions, run } = useWorkspace();
  const [older, setOlder] = useState<StudioAudit[]>([]);
  const [cursor, setCursor] = useState(data.auditsNextCursor);
  useEffect(() => setCursor(data.auditsNextCursor), [data.auditsNextCursor]);
  const all = useMemo(() => Array.from(new Map([...data.audits, ...older].map((audit) => [audit.id, audit])).values()), [data.audits, older]);
  const audits = all.filter((audit) => audit.versionId === version?.id);
  const carried = version && !audits.length ? openAdvice(version, versions, all) : null;
  const loadOlder = cursor ? () => run(async () => {
    const page = await thumbnailStudioApi.audits(data.id, cursor);
    setOlder((known) => [...known, ...page.items]);
    setCursor(page.nextCursor);
  }) : undefined;
  return { audits, carried, loadOlder };
}

/** What to fix on this thumbnail, and the one click that fixes it. */
export function AuditTab() {
  const { target: current, versions, work, project } = useWorkspace();
  const { audits, carried, loadOlder } = useAudits(current);
  const [opinions, setOpinions] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  if (!current) return <PanelBody><p className="py-10 text-center text-ui text-st-fg-2">{versions.length ? text.audit.choose : text.audit.none}</p></PanelBody>;

  const audit = audits.find((item) => item.id === openId) ?? audits[0];
  const running = work.operation.operations.find((operation) => !isStudioTerminal(operation.state) && operation.items.some((item) => item.action === 'audit' && item.input.sourceVersionId === current.id));
  const [plain, asked] = [work.auditCredits(false), work.auditCredits(true)];
  const added = plain !== null && asked !== null ? asked - plain : 0;
  const runAudit = (
    <div className="space-y-3">
      {!audit && <p className="flex items-center gap-1.5 text-ui-sm text-st-fg-2">{text.audit.scope}<InfoTip label={text.audit.scopeLabel}>{text.audit.scopeInfo}</InfoTip></p>}
      <Checkbox label={text.audit.opinions} info={added > 0 ? `${text.audit.opinionsInfo} ${common.adds(added)}` : text.audit.opinionsInfo} checked={opinions} onChange={setOpinions} />
      <Paid
        action={work.keys.audit(current.id, opinions)}
        label={audit ? text.audit.again : text.audit.run}
        credits={work.auditCredits(opinions)}
        secondary={Boolean(audit || carried)}
        disabled={project.dirty}
        buttonClassName="w-full"
        onRun={() => { setOpenId(null); void work.audit(current.id, opinions); }}
      />
    </div>
  );
  const before = (
    <>
      {running && (
        <div id={`studio-operation-${running.id}`} className="rounded-xl bg-st-fill p-5">
          <div tabIndex={-1} data-studio-focus=""><MakingStatus operation={running} item={running.items[0]} label={text.running.audit} /></div>
        </div>
      )}
      <FailedWork actions={['audit']} />
      {audits.length > 1 && (
        <Select aria-label={text.audit.earlier} value={audit.id} onChange={(event) => setOpenId(event.target.value)}>
          {audits.map((item) => <option key={item.id} value={item.id}>{text.audit.from(timeAgo(item.createdAt))}</option>)}
        </Select>
      )}
    </>
  );
  const after = (
    <>
      {!running && runAudit}
      {loadOlder && <Button size="sm" variant="ghost" className="-ml-2.5" onClick={() => void loadOlder()}>{text.audit.loadEarlier}</Button>}
    </>
  );
  if (audit) return <AuditReport key={audit.id} audit={audit} version={current} before={before} after={after} />;
  if (carried) return <AuditReport key={`${carried.audit.id}:${current.id}`} audit={carried.audit} left={carried.findings} version={current} before={before} after={after} />;
  return <PanelBody>{before}{after}</PanelBody>;
}
