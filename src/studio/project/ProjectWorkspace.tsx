import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StudioErrorText } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { StudioCreditsScope } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import { useContentReady } from '../../performance/useContentReady';
import { generationProgress } from '../../utils/studioGeneration';
import { common } from '../copy/common';
import { ideas as ideasText } from '../copy/ideas';
import { project as text } from '../copy/project';
import { Button, cn, IconButton, Notice, TabPanel, Tabs } from '../ui';
import { usePageTitle } from '../usePageTitle';
import { TABS } from './address';
import { AuditTab } from './AuditTab';
import { BoardView } from './BoardView';
import { CompareView } from './CompareView';
import { EditTab } from './EditTab';
import { Filmstrip } from './Filmstrip';
import { Frame } from './Frame';
import { IdeasView } from './IdeasView';
import { OneView } from './OneView';
import { DismissButton } from './parts';
import { ProjectHeader, ViewSwitch } from './ProjectHeader';
import { useRevisionOffer } from './revision';
import { RevisionSheet } from './RevisionSheet';
import { StylesSheet } from './StylesSheet';
import { SuggestionSheet } from './SuggestionSheet';
import { VersionTitle } from './VersionTitle';
import { useShortcuts } from './useShortcuts';
import { type LoadedProject, useWorkspaceState, type Workspace, WorkspaceProvider } from './useWorkspace';
import { VideoTab } from './VideoTab';
import { YouTubePreview } from './YouTubePreview';

/** A project: its thumbnails on one side, the tools on the other, every version below. */
export function ProjectWorkspace({ project }: { project: LoadedProject }) {
  const workspace = useWorkspaceState(project);
  const { data, creation, work, address, go, account, beside } = workspace;
  useContentReady('studio_editor_ready', true);
  const progress = creation && generationProgress(creation);
  usePageTitle(progress ? `${text.tabTitle(progress.ready, progress.total)}, ${data.name}` : data.name);

  const refused = useRevisionOffer(account, data.id, data.lastGeneration?.operationId, work.operation.operations);
  const issue = refused && refused.revisionId === data.currentRevisionId && !creation && refused.id !== workspace.revisedId ? refused : undefined;
  // Its own tile already says it.
  const onBoard = workspace.view === 'all' && workspace.tiles.some((tile) => tile.item?.id === issue?.id);
  const [revising, setRevising] = useState(false);

  return (
    <WorkspaceProvider value={workspace}>
      <div className="flex flex-col lg:h-full">
        <ProjectHeader />
        <Problems workspace={workspace} />
        {issue && !onBoard && (
          <div className="px-3 pb-3 sm:px-5">
            <Notice
              title={issue.errorCode === 'GENERATION_DECLINED' ? text.revise.declined : text.revise.rejected}
              action={<><Button size="sm" onClick={() => setRevising(true)}>{text.revise.offer}</Button><DismissButton onClick={() => workspace.setRevisedId(issue.id)} /></>}
            />
          </div>
        )}
        <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row">
          <Canvas workspace={workspace} onRevise={() => setRevising(true)} />
          <Tabs
            block
            label={text.tabs.label}
            value={workspace.tab}
            onChange={(tab) => go({ tab, ...(address.source ? { source: null, video: null } : {}) })}
            items={TABS.map((value) => ({ value, label: value === 'video' && !workspace.tiles.length ? text.tabs.first : text.tabs[value] }))}
            // Hidden, never removed: what was typed in a tool stays.
            className={cn('flex flex-col border-st-line max-lg:border-t lg:min-h-0 lg:w-80 lg:shrink-0 lg:border-l xl:w-[22.5rem]', !beside && 'hidden')}
            listClassName={cn('mx-4 mb-2 mt-4 w-auto shrink-0', beside !== 'tools' && 'hidden')}
          >
            {beside === 'details' && (
              <div className="flex shrink-0 items-center justify-between gap-2 pl-4 pr-2 pt-3">
                <h2 className="text-title font-semibold text-st-fg">{ideasText.details}</h2>
                <IconButton label={common.close} onClick={() => go({ tab: null, source: null, video: null })}><X aria-hidden="true" /></IconButton>
              </div>
            )}
            {TABS.map((value) => (
              <TabPanel key={value} keep value={value} className="flex min-h-0 flex-1 flex-col">
                <StudioCreditsScope availableCredits={workspace.available} noticeClassName="mx-4 mt-4">
                  {value === 'video' ? <VideoTab /> : value === 'edit' ? <EditTab /> : <AuditTab />}
                </StudioCreditsScope>
              </TabPanel>
            ))}
          </Tabs>
        </div>
      </div>
      {revising && issue && <RevisionSheet issueId={issue.id} onClose={() => setRevising(false)} />}
      <SuggestionSheet />
      <StylesSheet />
      <p role="status" aria-live="polite" className="sr-only">{work.operation.announcement}</p>
    </WorkspaceProvider>
  );
}

/** The thumbnails, as large as the page allows. */
function Canvas({ workspace, onRevise }: { workspace: Workspace; onRevise: () => void }) {
  const { view, current, tiles, parent, data, keep, history, shape, beside } = workspace;
  const { holding, setHolding } = useShortcuts(workspace);
  const release = () => setHolding(false);
  const hold = {
    onPointerDown: () => setHolding(true),
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onBlur: release,
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setHolding(true); } },
    onKeyUp: release,
  };
  const kept = current && data.selectedVersionId === current.id;
  const pinned = view === 'one' && shape === 'landscape' && Boolean(current);
  return (
    <section aria-label={text.views.one} className={cn('flex min-w-0 flex-col gap-3 bg-st-surface px-3 pb-3 sm:px-5 lg:min-h-0 lg:flex-1 lg:pb-3', pinned && 'max-lg:sticky max-lg:top-0 max-lg:z-20', beside === 'details' && 'max-lg:hidden')}>
      {view === 'ideas' ? <IdeasView /> : !tiles.length
        ? <Frame shape={shape}><div className="grid size-full place-items-center rounded-xl bg-st-fill p-6 text-center text-ui text-st-fg-2">{text.empty}</div></Frame>
        : view === 'all' || !current ? <BoardView onRevise={onRevise} />
          : view === 'compare' ? <CompareView />
            : view === 'youtube' ? <YouTubePreview title={current.title} />
              : <OneView holding={holding} />}
      {(current || (view === 'ideas' && tiles.length > 0)) && (
        <div className={cn('flex min-h-9 shrink-0 flex-wrap items-center gap-2', view !== 'one' && view !== 'youtube' && 'lg:hidden', view === 'ideas' && '-order-1')}>
          <ViewSwitch className="lg:hidden" />
          {current && (view === 'one' || view === 'youtube') && <VersionTitle version={current} className="max-lg:order-last lg:w-auto lg:min-w-0 lg:flex-1" />}
          {view === 'one' && current && (
            <>
              <div className="max-lg:min-w-0 max-lg:flex-1">{history.image(current).failed && <p role="status" className="text-ui-sm text-st-warning-fg">{text.previewFailed}</p>}</div>
              {parent && <IconButton label={text.before} keys="B" {...hold} className="touch-none select-none"><ArrowLeftRight aria-hidden="true" /></IconButton>}
              <Button variant={data.selectedVersionId ? 'secondary' : 'solid'} disabled={kept} onClick={() => void keep(current)}>{kept && <Check aria-hidden="true" />}{kept ? text.kept : text.keep}</Button>
            </>
          )}
        </div>
      )}
      {view !== 'all' && view !== 'ideas' && <Filmstrip />}
    </section>
  );
}

/** What stops the project from being saved or followed, with the way out. */
function Problems({ workspace: { project, error, dismissError, run, work } }: { workspace: Workspace }) {
  const navigate = useNavigate();
  const { saveError } = project;
  const [unread] = work.operation.queryErrors;
  const conflict = saveError?.code === 'PROJECT_CHANGED';
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => { if (saveError) region.current?.scrollIntoView?.({ block: 'nearest' }); }, [saveError]);
  if (!saveError && !error && !unread) return null;
  return (
    <div ref={region} className="space-y-2 px-3 pb-3 sm:px-5">
      {saveError && conflict && (
        <Notice tone="danger" title={text.save.conflict} action={<>
          <Button size="sm" onClick={() => void run(async () => { const copy = await project.copy(); navigate(`/ai-thumbnails/projects/${copy.id}`); })}>{text.save.copy}</Button>
          <Button size="sm" variant="solid" onClick={() => void run(project.reload)}>{text.save.reload}</Button>
        </>} />
      )}
      {saveError && !conflict && (
        <Notice tone="danger" title={text.save.failed} action={<Button size="sm" loading={project.saving} onClick={() => void run(() => project.save())}>{common.retry}</Button>}>
          <StudioErrorText error={saveError} />
        </Notice>
      )}
      {error && error.message !== saveError?.message && <Notice tone="danger" action={<DismissButton onClick={dismissError} />}><StudioErrorText error={error} /></Notice>}
      {unread && !saveError && <Notice>{text.save.unreachable}</Notice>}
    </div>
  );
}
