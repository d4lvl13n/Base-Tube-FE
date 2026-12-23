import React, { useEffect, useRef } from 'react';
import { AuditTabs } from '../../../studio/audit/AuditTabs';
import { AuditFailed } from '../../../studio/channel/AuditFailed';
import { AuditForm } from '../../../studio/channel/AuditForm';
import { AuditRecovery } from '../../../studio/channel/AuditRecovery';
import { AuditRunning } from '../../../studio/channel/AuditRunning';
import { BackToForm } from '../../../studio/channel/BackToForm';
import { PastAudits } from '../../../studio/channel/PastAudits';
import { Report } from '../../../studio/channel/Report';
import { ReportSkeleton } from '../../../studio/channel/ReportSkeleton';
import { reportId, useChannelAudit } from '../../../studio/channel/useChannelAudit';
import { usePastAudits } from '../../../studio/channel/usePastAudits';
import { YouTubeNotice } from '../../../studio/channel/YouTubeNotice';
import { channel as copy } from '../../../studio/copy/channel';
import { common } from '../../../studio/copy/common';
import { SignInGate } from '../../../studio/SignInGate';
import { Page, Skeleton, Working } from '../../../studio/ui';
import { focusTitle } from '../../../studio/ui/focusKeeper';

type Audit = ReturnType<typeof useChannelAudit>;

/** What should I do next on my channel? One link, then the report in the same place. */
const ChannelAuditPage: React.FC = () => {
  const audit = useChannelAudit();
  return (
    <>
      <PhaseSaid phase={audit.phase} />
      <Phase audit={audit} />
    </>
  );
};

/** Each phase replaces the page: it is said, and the focus follows to the new title. */
function PhaseSaid({ phase }: { phase: Audit['phase'] }) {
  const previous = useRef(phase);
  const from = previous.current;
  useEffect(() => {
    if (previous.current === phase) return;
    previous.current = phase;
    if (phase === 'running' || phase === 'report') focusTitle();
  }, [phase]);
  const said = phase === 'running' ? copy.running.title : phase === 'report' && from !== 'opening' ? copy.running.ready : '';
  return <p role="status" className="sr-only">{said}</p>;
}

function Phase({ audit }: { audit: Audit }) {
  const { phase, session, report, failure, youtube, draft } = audit;
  const past = usePastAudits(audit.account, phase === 'form');

  if (phase === 'report' && report) {
    return <Report key={reportId(report.audit) ?? 'unsaved'} audit={report.audit} onReset={audit.reset} onRerun={audit.rerun} rerunning={audit.auditing} />;
  }
  if (phase === 'opening') {
    return <ReportSkeleton back={<BackToForm onClick={audit.reset} />}><p role="status"><Working>{copy.opening}</Working></p></ReportSkeleton>;
  }
  if (phase === 'running' && session) return <AuditRunning channel={session.channel} startedAt={session.startedAt} />;
  if (phase === 'unknown' && session) {
    return <AuditRecovery account={audit.account} channel={session.channel} onStop={audit.stopWaiting} />;
  }
  if (phase === 'waiting') {
    return (
      <Page>
        <AuditTabs />
        <p role="status" className="sr-only">{common.loadingAccount}</p>
        <Skeleton className="h-44 rounded-2xl sm:h-32" />
      </Page>
    );
  }
  return (
    <SignInGate access={{ isAuthenticated: phase !== 'signIn', isAnonymous: true }} title={copy.signIn}>
      <Page>
        <AuditTabs />
        <div className="space-y-8">
          {youtube && <YouTubeNotice answer={youtube} onDismiss={audit.dismissYouTube} />}
          <div className="space-y-3">
            <AuditForm draft={draft} onDraft={audit.setDraft} onSubmit={audit.run} examples={past.audits?.length === 0} />
            {failure && <AuditFailed failure={failure} onRetry={audit.retry} onDismiss={audit.dismissFailure} />}
          </div>
          <PastAudits past={past} />
        </div>
      </Page>
    </SignInGate>
  );
}

export default ChannelAuditPage;
