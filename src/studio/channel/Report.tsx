import React, { useState } from 'react';
import { AnalyticsImportModal } from '../../components/pages/CTREngine/components/analyticsImport';
import { isChannelAuditV2, type ChannelAuditResult, type ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { Page, TabPanel, Tabs } from '../ui';
import { AboutSheet } from './AboutSheet';
import { day } from './format';
import { LegacyReport } from './LegacyReport';
import { NextTab } from './NextTab';
import { NumbersTab } from './NumbersTab';
import { PeersTab } from './PeersTab';
import { ReportProvider } from './ReportContext';
import { ReportHeader } from './ReportHeader';
import { isPrivate, readViews } from './reportParts';
import { useReportAddress, type ReportView } from './useReportAddress';
import { VideoDetailSheets } from './VideoDetailSheets';
import { VideosTab } from './VideosTab';

export interface ReportProps<T = ChannelAuditResult> {
  audit: T;
  onReset: () => void;
  onRerun?: () => void;
  rerunning: boolean;
}

export function Report({ audit, ...actions }: ReportProps) {
  return isChannelAuditV2(audit) ? <ChannelReport audit={audit} {...actions} /> : <LegacyReport audit={audit} {...actions} />;
}

/** What to do next first; what it rests on, one tab away. */
function ChannelReport({ audit, onReset, onRerun, rerunning }: ReportProps<ChannelPackagingAuditV2>) {
  const address = useReportAddress();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const views = readViews(audit);
  const view = views.includes(address.view) ? address.view : views[0];
  const openImport = () => setImportOpen(true);
  const panels: Record<ReportView, React.ReactNode> = {
    next: <NextTab audit={audit} />,
    videos: <VideosTab audit={audit} onImport={openImport} />,
    numbers: <NumbersTab audit={audit} onImport={openImport} />,
    peers: <PeersTab audit={audit} />,
  };

  return (
    <ReportProvider audit={audit} onOpenVideo={address.openVideo} onOpenReference={address.openReference}>
      <Page width="medium" className="[overflow-wrap:anywhere]">
        <ReportHeader channel={audit.channel} onReset={onReset} onRerun={onRerun} rerunning={rerunning} report={{ id: audit.id, onSources: () => setAboutOpen(true) }} />
        {view && (
          <Tabs label={copy.report.shownIn} value={view} onChange={address.setView} items={views.map((value) => ({ value, label: copy.report.views[value] }))} className="mt-6">
            {/* The first tab stays in the page: a test being filled in is not lost by a look at the numbers. */}
            {views.map((value) => <TabPanel key={value} value={value} keep={value === 'next'} className="pt-8">{panels[value]}</TabPanel>)}
          </Tabs>
        )}
        <p className="mt-14 text-ui-sm text-st-fg-3">
          {copy.report.honest(isPrivate(audit), day(audit.publicResearch?.asOf))}{' '}
          <button type="button" className="relative underline coarse:before:absolute coarse:before:-inset-x-2 coarse:before:-inset-y-3 coarse:before:content-[''] decoration-st-line-strong underline-offset-4 transition-colors duration-150 hover:text-st-fg" onClick={() => setAboutOpen(true)}>{copy.report.sources}</button>
        </p>
      </Page>
      <VideoDetailSheets audit={audit} videoId={address.videoId} referenceId={address.referenceId} onClose={address.close} />
      <AboutSheet audit={audit} open={aboutOpen} onOpenChange={setAboutOpen} />
      <AnalyticsImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} onImported={() => onRerun?.()} />
    </ReportProvider>
  );
}
