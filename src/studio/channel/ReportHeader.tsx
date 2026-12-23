import React from 'react';
import { Download, Info, MoreHorizontal, RefreshCw } from 'lucide-react';
import { channel as copy } from '../copy/channel';
import { formatCount } from '../plan/format';
import { cn, IconButton, Menu, MenuItem, Notice, Spinner } from '../ui';
import { BackToForm } from './BackToForm';
import { ChannelAvatar } from './ChannelAvatar';
import { FreshAudit } from './FreshAudit';
import { useExportReport } from './useExportReport';

export interface ReportHeaderProps {
  channel: { title: string; subscribers?: number | null };
  onReset: () => void;
  /** Missing when the channel of the report is not known for sure. */
  onRerun?: () => void;
  rerunning: boolean;
  /** Only the current kind of report can be downloaded and explained. */
  report?: { id?: number; onSources: () => void };
}

/** Whose report this is, and what can be done with the whole of it. */
export function ReportHeader({ channel, onReset, onRerun, rerunning, report }: ReportHeaderProps) {
  const file = useExportReport(report?.id);
  const saved = Boolean(report?.id);
  return (
    <>
      <BackToForm onClick={onReset} disabled={rerunning} />
      <header className={cn('flex items-center justify-between gap-x-6 gap-y-4', !report && 'flex-wrap')}>
        <div className="flex min-w-0 items-center gap-4">
          <ChannelAvatar name={channel.title} className="size-12 text-title" />
          <div className="min-w-0">
            <h1 className="line-clamp-2 text-display font-semibold text-st-fg">{channel.title}</h1>
            {/* Older reports saved 0 when YouTube's count could not be read. */}
            {channel.title && <p className="text-ui-sm tabular-nums text-st-fg-2">{channel.subscribers ? copy.report.subscribers(formatCount(channel.subscribers)) : copy.report.noSubscribers}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* On a phone the action moves into the menu, so the report starts higher. */}
          <div className={cn(report && 'hidden sm:block')}><FreshAudit onRun={onRerun} running={rerunning} /></div>
          {report && (
            <Menu
              label={copy.report.more}
              align="end"
              trigger={<IconButton label={copy.report.more} variant="secondary">{file.exporting ? <Spinner /> : <MoreHorizontal aria-hidden="true" />}</IconButton>}
            >
              {onRerun && <div className="sm:hidden"><MenuItem icon={<RefreshCw aria-hidden="true" />} disabled={rerunning} onSelect={onRerun}>{copy.report.fresh}</MenuItem></div>}
              <MenuItem icon={<Download aria-hidden="true" />} disabled={!saved || file.exporting} onSelect={() => void file.run()}>{file.exporting ? copy.report.downloading : copy.report.download}</MenuItem>
              <MenuItem icon={<Info aria-hidden="true" />} onSelect={report.onSources}>{copy.report.sources}</MenuItem>
            </Menu>
          )}
        </div>
      </header>
      {report && !saved && <Notice tone="warning" role="alert" className="mt-4"><p>{copy.report.notSaved}</p></Notice>}
      {file.failed && <Notice tone="danger" className="mt-4"><p>{copy.report.downloadFailed}</p></Notice>}
    </>
  );
}
